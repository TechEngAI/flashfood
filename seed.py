import random
import string
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from geoalchemy2.elements import WKTElement
import models
from database import SessionLocal, engine
import auth

# Ensure tables exist
models.Base.metadata.create_all(bind=engine)


def random_claim_code():
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=6))


def upsert_user(
    db: Session,
    *,
    email: str,
    phone_number: str,
    username: str,
    full_name: str,
    role,
    address: str,
    price_per_kg=None,
    latitude: float = 6.5244,
    longitude: float = 3.3792
):
    user = db.query(models.User).filter(models.User.email == email).first()
    if user:
        return user

    user = models.User(
        username=username,
        full_name=full_name,
        email=email,
        phone_number=phone_number,
        hashed_password=auth.get_password_hash("password123"),
        role=role,
        state="Lagos",
        address=address,
        latitude=latitude,
        longitude=longitude,
        is_active=True,
        wallet_balance=25000,
        trust_score=180,
        price_per_kg=price_per_kg,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def seed_data():
    db = SessionLocal()
    try:
        vendor = upsert_user(
            db,
            email="vendor@flashfood.dev",
            phone_number="08011223344",
            username="vendor_flashfood",
            full_name="Mama Put Vendor",
            role=models.RoleEnum.VENDOR,
            address="Yaba, Lagos",
            latitude=6.5150,
            longitude=3.3670,
        )
        recycler = upsert_user(
            db,
            email="recycler@flashfood.dev",
            phone_number="08055667788",
            username="recycler_flashfood",
            full_name="Green Cycle Partner",
            role=models.RoleEnum.RECYCLER,
            address="Surulere, Lagos",
            price_per_kg=350,
            latitude=6.4969,
            longitude=3.3578,
        )
        producer = upsert_user(
            db,
            email="producer@flashfood.dev",
            phone_number="08099887766",
            username="producer_flashfood",
            full_name="Ada Waste Producer",
            role=models.RoleEnum.CONSUMER,
            address="Lekki, Lagos",
            latitude=6.4698,
            longitude=3.5852,
        )

        fake_listings = [
            {"title": "Jollof Rice & Chicken", "price": 2500, "flash": 1200},
            {"title": "Pounded Yam & Egusi", "price": 3000, "flash": 1500},
            {"title": "Meat Pie (Pack of 5)", "price": 2000, "flash": 1000},
        ]

        for item in fake_listings:
            existing_listing = db.query(models.FoodListing).filter(
                models.FoodListing.vendor_id == vendor.id,
                models.FoodListing.title == item["title"]
            ).first()
            if existing_listing:
                continue

            lon = round(random.uniform(3.30, 3.50), 6)
            lat = round(random.uniform(6.40, 6.60), 6)
            point_wkt = f'POINT({lon} {lat})'
            expiry = datetime.now(timezone.utc) + timedelta(hours=random.randint(2, 12))

            listing = models.FoodListing(
                vendor_id=vendor.id,
                title=item["title"],
                description=f"Freshly prepared {item['title']}. Available for flash pickup.",
                original_price=item["price"],
                flash_price=item["flash"],
                quantity=random.randint(1, 5),
                expiry_time=expiry,
                is_active=True,
                location=WKTElement(point_wkt, srid=4326)
            )
            db.add(listing)

        db.commit()

        existing_pickup = db.query(models.WastePickup).filter(
            models.WastePickup.recycler_id == recycler.id,
            models.WastePickup.producer_id == producer.id
        ).first()
        if not existing_pickup:
            db.add(models.WastePickup(
                producer_id=producer.id,
                recycler_id=recycler.id,
                claim_code=random_claim_code(),
                distance_km=4.2,
                status=models.PickupStatusEnum.BOOKED,
            ))
            db.add(models.WastePickup(
                producer_id=producer.id,
                recycler_id=recycler.id,
                claim_code=random_claim_code(),
                distance_km=2.1,
                weight_kg=12.5,
                payout_amount=4375,
                status=models.PickupStatusEnum.COMPLETED,
                completed_at=datetime.now(timezone.utc) - timedelta(days=1),
            ))
            db.commit()

        print("Seed data inserted successfully for vendor and recycler flows.")

    except Exception as e:
        print(f"An error occurred: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    seed_data()
