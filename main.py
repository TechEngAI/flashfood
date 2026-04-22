import random
import string
import math
from typing import Optional
from datetime import datetime, timezone, timedelta
from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
try:
    import fastapi.middleware.gzip as gzip_module
except ImportError:
    import starlette.middleware.gzip as gzip_module
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, text
from geoalchemy2.elements import WKTElement
import models
import schemas
import auth
from database import engine, get_db
from storage import upload_image_local

# Create the database tables
models.Base.metadata.create_all(bind=engine)
with engine.connect().execution_options(isolation_level="AUTOCOMMIT") as connection:
    connection.execute(text("""
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'roleenum') THEN
                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_enum e
                    JOIN pg_type t ON t.oid = e.enumtypid
                    WHERE t.typname = 'roleenum' AND e.enumlabel = 'RECYCLER'
                ) THEN
                    ALTER TYPE roleenum ADD VALUE 'RECYCLER';
                END IF;
            END IF;
        END
        $$;
    """))
    connection.execute(text("ALTER TABLE food_listings ADD COLUMN IF NOT EXISTS image_url VARCHAR"))
    connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS price_per_kg DOUBLE PRECISION"))
    connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION"))
    connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION"))

app = FastAPI(title="Nigeria Circular Economy App - Phase 1: Flash-Food")
app.mount("/static", StaticFiles(directory="static"), name="static")

# CORS Setup for Vite/React Frontend Integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# The "Nigeria Factor": Gzip middleware for payload compression to save user data
app.add_middleware(gzip_module.GZipMiddleware, minimum_size=1000)

@app.get("/")
def read_root():
    return {"status": "Flash-Food API is Live"}

@app.get("/health")
def health_check():
    return {"status": "ok", "middleware": "gzip_active"}

def deactivate_expired_listings(db: Session):
    """Background task logic to toggle is_active = False for expired listings"""
    current_utc = datetime.now(timezone.utc)
    db.query(models.FoodListing).filter(
        models.FoodListing.is_active == True,
        models.FoodListing.expiry_time < current_utc
    ).update({"is_active": False}, synchronize_session=False)
    db.commit()


def normalize_order_status(status_value) -> models.OrderStatusEnum:
    raw_value = status_value.value if isinstance(status_value, models.OrderStatusEnum) else str(status_value or "")
    normalized = raw_value.upper()
    if normalized == "PENDING":
        normalized = "RESERVED"
    return models.OrderStatusEnum(normalized)


def can_use_recycler_features(user: models.User) -> bool:
    return user.role == models.RoleEnum.RECYCLER or (
        user.role == models.RoleEnum.CONSUMER and user.price_per_kg is not None and float(user.price_per_kg) > 0
    )


def serialize_user_response(user: models.User) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "full_name": user.full_name,
        "email": user.email,
        "phone_number": user.phone_number,
        "role": user.role,
        "state": user.state,
        "address": user.address,
        "latitude": user.latitude,
        "longitude": user.longitude,
        "is_active": user.is_active,
        "wallet_balance": user.wallet_balance,
        "trust_score": user.trust_score,
        "price_per_kg": user.price_per_kg,
        "can_recycle": can_use_recycler_features(user),
    }


def serialize_recycler_pickup(pickup: models.WastePickup) -> dict:
    return {
        "id": pickup.id,
        "producer_name": pickup.producer.full_name,
        "distance_km": pickup.distance_km,
        "claim_code": pickup.claim_code,
        "status": pickup.status,
        "weight_kg": pickup.weight_kg,
        "payout_amount": pickup.payout_amount,
        "created_at": pickup.created_at,
        "completed_at": pickup.completed_at,
    }


def haversine_km(lat1: Optional[float], lon1: Optional[float], lat2: Optional[float], lon2: Optional[float]) -> float:
    if None in (lat1, lon1, lat2, lon2):
        return 0.0

    radius_km = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(radius_km * c, 2)

@app.post("/token")
def login_for_access_token(db: Session = Depends(get_db), form_data: OAuth2PasswordRequestForm = Depends()):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your OTP before logging in.",
        )

    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.phone_number, "role": user.role}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer", "user_metadata": serialize_user_response(user)}

@app.post("/register", response_model=schemas.UserResponse)
def register_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(
        or_(
            models.User.email == user.email,
            models.User.username == user.username,
            models.User.phone_number == user.phone_number
        )
    ).first()
    
    if db_user:
        if db_user.email == user.email:
            raise HTTPException(status_code=400, detail="Email already registered")
        if db_user.username == user.username:
            raise HTTPException(status_code=400, detail="Username already registered")
        if db_user.phone_number == user.phone_number:
            raise HTTPException(status_code=400, detail="Phone number already registered")
    
    hashed_password = auth.get_password_hash(user.password)
    otp = f"{random.randint(0, 9999):04d}"
    now = datetime.now(timezone.utc)
    
    new_user = models.User(
        username=user.username,
        full_name=user.full_name,
        email=user.email,
        phone_number=user.phone_number,
        hashed_password=hashed_password,
        role=user.role,
        state=user.state,
        address=user.address,
        latitude=user.latitude,
        longitude=user.longitude,
        price_per_kg=user.price_per_kg,
        is_active=False,
        otp_code=otp,
        otp_created_at=now,
        otp_attempts=0
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    print(f"\n[MOCK SMS] Flash-Food OTP for {new_user.phone_number}: {otp}\n")
    return new_user

@app.post("/verify-otp")
def verify_otp(otp_data: schemas.OTPVerify, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.phone_number == otp_data.phone_number).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if user.is_active:
        return {"message": "User is already verified"}
        
    if user.otp_attempts >= 3:
        raise HTTPException(status_code=400, detail="Maximum OTP attempts reached. Please request a new resend.")
        
    if user.otp_created_at:
        # Check if the OTP is older than 5 minutes (300 seconds)
        time_diff = datetime.now(timezone.utc) - user.otp_created_at
        if time_diff.total_seconds() > 300:
            raise HTTPException(status_code=400, detail="OTP has expired")
            
    if user.otp_code != otp_data.otp_code:
        user.otp_attempts += 1
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid OTP code")
        
    user.is_active = True
    user.otp_code = None
    user.otp_attempts = 0
    db.commit()
    
    return {"message": "Account successfully verified"}

@app.get("/users/me", response_model=schemas.UserResponse)
def read_users_me(current_user: models.User = Depends(auth.get_current_user)):
    return serialize_user_response(current_user)


@app.patch("/api/recycler/profile", response_model=schemas.UserResponse)
@app.patch("/api/users/me", response_model=schemas.UserResponse)
def update_recycler_profile(
    payload: schemas.UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if current_user.role == models.RoleEnum.VENDOR and payload.price_per_kg is not None:
        raise HTTPException(status_code=403, detail="Vendors cannot enable recycler mode on this profile")

    if payload.price_per_kg is not None:
        if payload.price_per_kg <= 0:
            raise HTTPException(status_code=400, detail="Buying price per KG must be greater than zero")
        current_user.price_per_kg = payload.price_per_kg

    db.commit()
    db.refresh(current_user)
    return serialize_user_response(current_user)


@app.get("/api/recycler/pickups")
def get_recycler_pickups(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if not can_use_recycler_features(current_user):
        raise HTTPException(status_code=403, detail="Only recyclers can view pickups")

    pickups = db.query(models.WastePickup).filter(
        models.WastePickup.recycler_id == current_user.id
    ).order_by(models.WastePickup.created_at.desc()).all()

    active_pickups = [serialize_recycler_pickup(pickup) for pickup in pickups if pickup.status == models.PickupStatusEnum.BOOKED]
    history_pickups = [serialize_recycler_pickup(pickup) for pickup in pickups if pickup.status == models.PickupStatusEnum.COMPLETED]

    return {
        "active_pickups": active_pickups,
        "history_pickups": history_pickups
    }


@app.get("/api/wallet/balance", response_model=schemas.WalletBalanceResponse)
@app.get("/api/recycler/dashboard", response_model=schemas.RecyclerDashboardResponse)
def get_recycler_dashboard(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db.refresh(current_user)
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "wallet_balance": current_user.wallet_balance,
        "price_per_kg": current_user.price_per_kg or 0.0,
        "can_recycle": can_use_recycler_features(current_user),
    }


@app.get("/api/recyclers/nearby", response_model=list[schemas.RecyclerNearbyResponse])
def get_nearby_recyclers(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if current_user.role not in [models.RoleEnum.CONSUMER, models.RoleEnum.VENDOR]:
        raise HTTPException(status_code=403, detail="Only producers can search for recyclers")

    recyclers = db.query(models.User).filter(
        models.User.id != current_user.id,
        models.User.is_active == True,
        models.User.price_per_kg.isnot(None),
        models.User.price_per_kg > 0,
        or_(
            models.User.role == models.RoleEnum.RECYCLER,
            models.User.role == models.RoleEnum.CONSUMER
        )
    ).all()

    nearby_recyclers = []
    for recycler in recyclers:
        nearby_recyclers.append({
            "id": recycler.id,
            "full_name": recycler.full_name,
            "price_per_kg": recycler.price_per_kg or 0.0,
            "distance_km": haversine_km(current_user.latitude, current_user.longitude, recycler.latitude, recycler.longitude),
        })

    return sorted(nearby_recyclers, key=lambda recycler: recycler["distance_km"])


@app.post("/api/recycle-orders", response_model=schemas.RecycleOrderCreateResponse)
def create_recycle_order(
    payload: schemas.RecycleOrderCreateRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if current_user.role not in [models.RoleEnum.CONSUMER, models.RoleEnum.VENDOR]:
        raise HTTPException(status_code=403, detail="Only producers can book a recycler pickup")

    recycler = db.query(models.User).filter(
        models.User.id == payload.recycler_id,
        models.User.is_active == True,
        models.User.price_per_kg.isnot(None),
        models.User.price_per_kg > 0,
        or_(
            models.User.role == models.RoleEnum.RECYCLER,
            models.User.role == models.RoleEnum.CONSUMER
        )
    ).first()
    if not recycler:
        raise HTTPException(status_code=404, detail="Recycler not found")
    if not recycler.price_per_kg or recycler.price_per_kg <= 0:
        raise HTTPException(status_code=400, detail="Recycler has not set a valid price per KG")

    claim_code = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
    distance_km = haversine_km(current_user.latitude, current_user.longitude, recycler.latitude, recycler.longitude)

    recycle_order = models.WastePickup(
        producer_id=current_user.id,
        recycler_id=recycler.id,
        claim_code=claim_code,
        distance_km=distance_km,
        status=models.PickupStatusEnum.BOOKED,
    )
    db.add(recycle_order)
    db.commit()
    db.refresh(recycle_order)

    return {
        "id": recycle_order.id,
        "claim_code": recycle_order.claim_code,
        "recycler_name": recycler.full_name,
        "price_per_kg": recycler.price_per_kg,
        "distance_km": recycle_order.distance_km,
        "status": recycle_order.status,
    }


@app.post("/api/recycler/pickups/verify", response_model=schemas.RecyclerPickupResponse)
@app.post("/api/recycler/pickups/verify-collection", response_model=schemas.RecyclerPickupResponse)
def verify_recycler_pickup(
    payload: schemas.RecyclerPickupVerifyRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if not can_use_recycler_features(current_user):
        raise HTTPException(status_code=403, detail="Only recyclers can verify pickups")
    if payload.weight_kg <= 0:
        raise HTTPException(status_code=400, detail="Final weight must be greater than zero")
    if not current_user.price_per_kg or current_user.price_per_kg <= 0:
        raise HTTPException(status_code=400, detail="Please set your buying price per KG first")

    pickup = db.query(models.WastePickup).filter(
        models.WastePickup.id == payload.pickup_id,
        models.WastePickup.recycler_id == current_user.id
    ).first()
    if not pickup:
        raise HTTPException(status_code=404, detail="Pickup not found")
    if pickup.status == models.PickupStatusEnum.COMPLETED:
        raise HTTPException(status_code=400, detail="Pickup is already completed")
    if pickup.claim_code.upper() != payload.claim_code.upper():
        raise HTTPException(status_code=400, detail="Invalid claim code")
    db.refresh(current_user)

    weight = float(payload.weight_kg)
    price = float(current_user.price_per_kg)
    total_payout = weight * price
    print(f"DEBUG: Recycler ID: {current_user.id}, Balance: {current_user.wallet_balance}, Payout: {total_payout}")

    if float(current_user.wallet_balance) < float(total_payout):
        raise HTTPException(status_code=400, detail=f"Required: {total_payout}, Found: {current_user.wallet_balance}")

    try:
        pickup.weight_kg = weight
        pickup.payout_amount = total_payout
        pickup.status = models.PickupStatusEnum.COMPLETED
        pickup.completed_at = datetime.now(timezone.utc)
        current_user.wallet_balance = float(current_user.wallet_balance) - float(total_payout)
        pickup.producer.wallet_balance = float(pickup.producer.wallet_balance) + total_payout

        recycler_transaction = models.WalletTransaction(
            user_id=current_user.id,
            amount=total_payout,
            transaction_type=models.TransactionTypeEnum.DEBIT,
            reference=f"Payment for Waste Pickup #{pickup.id}"
        )
        producer_transaction = models.WalletTransaction(
            user_id=pickup.producer.id,
            amount=total_payout,
            transaction_type=models.TransactionTypeEnum.CREDIT,
            reference=f"Recycling earnings from Pickup #{pickup.id}"
        )
        db.add(recycler_transaction)
        db.add(producer_transaction)
        db.commit()
        db.refresh(pickup)
        return serialize_recycler_pickup(pickup)
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to complete pickup verification")

@app.post("/listings/", response_model=schemas.ListingResponse)
def create_listing(
    listing: schemas.ListingCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if current_user.role != models.RoleEnum.VENDOR:
        raise HTTPException(status_code=403, detail="Only vendors can create listings")
    
    # Store lat/long as a WKTElement POINT format: POINT(lon lat)
    point_wkt = f'POINT({listing.longitude} {listing.latitude})'
    
    new_listing = models.FoodListing(
        vendor_id=current_user.id,
        title=listing.title,
        description=listing.description,
        original_price=listing.original_price,
        flash_price=listing.flash_price,
        delivery_fee=listing.delivery_fee,
        quantity=listing.quantity,
        expiry_time=listing.expiry_time,
        image_url=listing.image_url,
        location=WKTElement(point_wkt, srid=4326)
    )
    db.add(new_listing)
    db.commit()
    db.refresh(new_listing)

    # Trigger background task to clean up expired listings asynchronously
    background_tasks.add_task(deactivate_expired_listings, db)
    
    return new_listing


@app.post("/api/uploads/image", response_model=schemas.ImageUploadResponse)
def upload_listing_image(
    image: UploadFile = File(...),
    current_user: models.User = Depends(auth.get_current_user)
):
    if current_user.role != models.RoleEnum.VENDOR:
        raise HTTPException(status_code=403, detail="Only vendors can upload listing images")

    image_url = upload_image_local(image)
    return {"image_url": image_url}

@app.get("/listings/me", response_model=list[schemas.ListingResponse])
def get_my_listings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if current_user.role != models.RoleEnum.VENDOR:
        raise HTTPException(status_code=403, detail="Only vendors can view their listings")
        
    my_listings = db.query(models.FoodListing).filter(
        models.FoodListing.vendor_id == current_user.id,
        models.FoodListing.is_active == True
    ).order_by(models.FoodListing.expiry_time.asc()).all()
    
    return my_listings


@app.get("/api/vendor/listings", response_model=list[schemas.ListingResponse])
def get_vendor_active_listings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    return get_my_listings(db=db, current_user=current_user)

@app.get("/api/listings", response_model=list[schemas.ListingResponse])
def get_api_listings(
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    radius: float = 50.0,
    db: Session = Depends(get_db)
):
    """
    Location-aware GET endpoint for food listings.
    Supports optional lat, lng, and radius (default 10km).
    """
    if lat is None or lng is None:
        # Default approximation for Lagos
        lat, lng = 6.5244, 3.3792

    deactivate_expired_listings(db)

    user_location = func.ST_SetSRID(func.ST_MakePoint(lng, lat), 4326)
    radius_meters = radius * 1000

    distance_expr = func.ST_Distance(models.FoodListing.location, user_location).label("distance")

    current_utc = datetime.now(timezone.utc)
    
    results = db.query(models.FoodListing, distance_expr, models.User.full_name.label("vendor_name")).join(
        models.User, models.FoodListing.vendor_id == models.User.id
    ).filter(
        models.FoodListing.is_active == True,
        models.FoodListing.quantity > 0,
        models.FoodListing.expiry_time > current_utc,
        func.ST_DWithin(models.FoodListing.location, user_location, radius_meters)
    ).order_by(distance_expr.asc()).all()

    response_listings = []
    for listing, dist, vendor_name in results:
        listing.distance_km = dist / 1000.0 if dist is not None else 0.0
        listing.vendor_name = vendor_name
        response_listings.append(listing)

    return response_listings

@app.get("/listings/all", response_model=list[schemas.ListingResponse])
def get_all_active_listings(db: Session = Depends(get_db)):
    """
    Fetch all globally active listings where quantity is greater than 0
    and hasn't expired.
    """
    active_listings = db.query(models.FoodListing).filter(
        models.FoodListing.is_active == True,
        models.FoodListing.expiry_time > func.now()
    ).order_by(models.FoodListing.expiry_time.asc()).all()
    
    return active_listings

@app.get("/nearby-food/", response_model=list[schemas.ListingResponse])
def get_nearby_food(
    lat: float, 
    lng: float, 
    radius_km: float = 2.0, 
    db: Session = Depends(get_db)
):
    """
    Geospatial query to get active listings within a specified radius.
    Radius is multiplied by 1000 since ST_DWithin Uses meters for Geography type.
    """
    user_location = WKTElement(f'POINT({lng} {lat})', srid=4326)
    radius_meters = radius_km * 1000

    nearby_listings = db.query(models.FoodListing).filter(
        models.FoodListing.is_active == True,
        func.ST_DWithin(models.FoodListing.location, user_location, radius_meters)
    ).all()

    return nearby_listings

@app.post("/api/orders/claim/{listing_id}", response_model=schemas.OrderResponse)
def claim_order(
    listing_id: int,
    payload: Optional[schemas.OrderClaimPayload] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if current_user.role != models.RoleEnum.CONSUMER:
        raise HTTPException(status_code=403, detail="Only consumers can claim items")
        
    if not current_user.phone_number:
        raise HTTPException(status_code=400, detail="Incomplete Phone Number. Please update your profile.")
        
    # Lock the row for update to prevent race conditions during checkout
    listing = db.query(models.FoodListing).filter(
        models.FoodListing.id == listing_id
    ).with_for_update().first()
    
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
        
    if listing.quantity <= 0:
        raise HTTPException(status_code=400, detail="Listing is out of stock")

    if listing.expiry_time < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Listing has expired")
        
    total_cost = listing.flash_price + listing.delivery_fee
    if current_user.wallet_balance < total_cost:
        raise HTTPException(status_code=400, detail="Transaction failed: Consumer wallet has insufficient funds.")
    
    # Process Distance calculation safely limiting deliveries tightly onto 1km
    if payload and payload.delivery_lat is not None and payload.delivery_lng is not None:
        delivery_location = func.ST_SetSRID(func.ST_MakePoint(payload.delivery_lng, payload.delivery_lat), 4326)
        distance = db.query(func.ST_Distance(listing.location, delivery_location)).scalar()
        if distance is not None and distance > 1000:
            raise HTTPException(status_code=400, detail="Delivery address is too far from this vendor. Please choose a closer point or a different meal.")

    # Decrement item quantity
    listing.quantity -= 1

    # Generate 6-digit alphanumeric pickup code
    pickup_code = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))

    new_order = models.Order(
        consumer_id=current_user.id,
        listing_id=listing.id,
        status=models.OrderStatusEnum.RESERVED,
        pickup_code=pickup_code,
        claim_code=pickup_code,
        delivery_address=current_user.address,
        delivery_type=payload.delivery_type if payload else 'live',
        delivery_address_name=payload.delivery_address_name if payload else None,
        delivery_lat=payload.delivery_lat if payload else None,
        delivery_lng=payload.delivery_lng if payload else None,
        consumer_phone=current_user.phone_number
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)
    
    return new_order

@app.get("/api/vendor/orders", response_model=list[schemas.VendorOrderResponse])
def get_vendor_orders(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    if current_user.role != models.RoleEnum.VENDOR:
        raise HTTPException(status_code=403, detail="Only vendors can view orders")
        
    orders = db.query(models.Order, models.FoodListing, models.User).join(
        models.FoodListing, models.Order.listing_id == models.FoodListing.id
    ).join(
        models.User, models.Order.consumer_id == models.User.id
    ).filter(
        models.FoodListing.vendor_id == current_user.id,
        models.Order.status.in_([
            models.OrderStatusEnum.RESERVED,
            models.OrderStatusEnum.PENDING_DELIVERY,
            models.OrderStatusEnum.COMPLETED,
        ])
    ).order_by(models.Order.created_at.desc()).all()
    
    vendor_orders = []
    for order, listing, consumer in orders:
        vendor_orders.append({
            "id": order.id,
            "consumer_id": order.consumer_id,
            "listing_id": order.listing_id,
            "status": normalize_order_status(order.status),
            "pickup_code": order.pickup_code,
            "claim_code": order.claim_code,
            "created_at": order.created_at,
            "delivery_address": order.delivery_address,
            "delivery_type": order.delivery_type,
            "delivery_address_name": order.delivery_address_name,
            "delivery_lat": order.delivery_lat,
            "delivery_lng": order.delivery_lng,
            "consumer_phone": order.consumer_phone,
            "consumer_name": consumer.full_name,
            "listing_title": listing.title,
            "total_earnings": listing.flash_price + listing.delivery_fee,
            "delivery_fee": listing.delivery_fee
        })
        
    return vendor_orders

@app.post("/api/orders/verify-delivery")
def verify_claim_code_delivery(
    payload: schemas.VerifyClaimRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if current_user.role != models.RoleEnum.VENDOR:
        raise HTTPException(status_code=403, detail="Only vendors can verify codes")
        
    order = db.query(models.Order).filter(models.Order.id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    if order.claim_code.upper() != payload.claim_code.upper():
        raise HTTPException(status_code=400, detail="Invalid Verification Code.")
        
    if order.status == models.OrderStatusEnum.COMPLETED:
        raise HTTPException(status_code=400, detail="Order is already completed.")

    # Execute Wallet Ledger Handshake (Atomic Transaction Block)
    total_amount = order.listing.flash_price + order.listing.delivery_fee
    consumer = order.consumer

    if consumer.wallet_balance < total_amount:
        raise HTTPException(status_code=400, detail="Transaction failed: Consumer wallet has insufficient funds.")

    try:
        # Wallet transfers and status completion must succeed in the same commit.
        consumer.wallet_balance -= total_amount
        current_user.wallet_balance += total_amount
        order.status = models.OrderStatusEnum.COMPLETED

        consumer_tx = models.WalletTransaction(
            user_id=consumer.id,
            amount=total_amount,
            transaction_type=models.TransactionTypeEnum.DEBIT,
            reference=f"Payment for Order #{order.id}"
        )
        vendor_tx = models.WalletTransaction(
            user_id=current_user.id,
            amount=total_amount,
            transaction_type=models.TransactionTypeEnum.CREDIT,
            reference=f"Earnings from Order #{order.id}"
        )
        
        db.add(consumer_tx)
        db.add(vendor_tx)
        db.commit()
        return {"message": "Verification Successful", "amount_earned": total_amount}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail="Internal server error during transaction processing.")

@app.get("/api/orders/me", response_model=list[schemas.ConsumerOrderResponse])
def get_consumer_orders(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    if current_user.role != models.RoleEnum.CONSUMER:
        raise HTTPException(status_code=403, detail="Only consumers can view their orders")

    current_utc = datetime.now(timezone.utc)

    expired_listing_ids = [
        listing_id
        for (listing_id,) in db.query(models.FoodListing.id).filter(
            models.FoodListing.expiry_time < current_utc
        ).all()
    ]
    if expired_listing_ids:
        db.query(models.Order).filter(
            models.Order.status == models.OrderStatusEnum.RESERVED,
            models.Order.listing_id.in_(expired_listing_ids)
        ).update(
            {models.Order.status: models.OrderStatusEnum.EXPIRED},
            synchronize_session=False
        )
        db.commit()

    active_orders = db.query(models.Order, models.FoodListing, models.User).join(
        models.FoodListing, models.Order.listing_id == models.FoodListing.id
    ).join(
        models.User, models.FoodListing.vendor_id == models.User.id
    ).filter(
        models.Order.consumer_id == current_user.id,
        models.Order.status == models.OrderStatusEnum.RESERVED,
        models.FoodListing.expiry_time > current_utc,
    ).order_by(models.Order.created_at.desc()).all()

    history_orders = db.query(models.Order, models.FoodListing, models.User).join(
        models.FoodListing, models.Order.listing_id == models.FoodListing.id
    ).join(
        models.User, models.FoodListing.vendor_id == models.User.id
    ).filter(
        models.Order.consumer_id == current_user.id,
        models.Order.status.in_([
            models.OrderStatusEnum.EXPIRED,
            models.OrderStatusEnum.COMPLETED,
        ])
    ).order_by(models.Order.created_at.desc()).all()

    consumer_orders = []
    for order, listing, vendor in [*active_orders, *history_orders]:
        consumer_orders.append({
            "id": order.id,
            "listing_id": order.listing_id,
            "status": normalize_order_status(order.status),
            "claim_code": order.claim_code,
            "created_at": order.created_at,
            "expiry_time": listing.expiry_time,
            "delivery_lat": order.delivery_lat,
            "delivery_lng": order.delivery_lng,
            "vendor_name": vendor.full_name,
            "food_title": listing.title,
            "listing_title": listing.title,
            "total_cost": listing.flash_price + listing.delivery_fee
        })
        
    return consumer_orders

@app.post("/api/wallet/deposit")
def deposit_funds(
    payload: schemas.DepositRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    current_user.wallet_balance += payload.amount
    
    transaction = models.WalletTransaction(
        user_id=current_user.id,
        amount=payload.amount,
        transaction_type=models.TransactionTypeEnum.CREDIT,
        reference="Top-up"
    )
    db.add(transaction)
    db.commit()
    return {"message": "Deposit successful", "new_balance": current_user.wallet_balance}

@app.get("/api/wallet/transactions", response_model=list[schemas.TransactionResponse])
def get_my_transactions(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    transactions = db.query(models.WalletTransaction).filter(
        models.WalletTransaction.user_id == current_user.id
    ).order_by(models.WalletTransaction.timestamp.desc()).all()
    return transactions
