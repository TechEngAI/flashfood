import enum
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from geoalchemy2 import Geography
from database import Base

class RoleEnum(str, enum.Enum):
    CONSUMER = "Consumer"
    VENDOR = "Vendor"
    RECYCLER = "RECYCLER"
    AGGREGATOR = "Aggregator"

class OrderStatusEnum(str, enum.Enum):
    RESERVED = "RESERVED"
    PENDING_DELIVERY = "PENDING_DELIVERY"
    CLAIMED = "CLAIMED"
    COMPLETED = "COMPLETED"
    EXPIRED = "EXPIRED"
    RESERVED_LEGACY = "reserved"
    PENDING_LEGACY = "PENDING"
    PENDING_LEGACY_LOWER = "pending"
    PENDING_DELIVERY_LEGACY = "pending_delivery"
    CLAIMED_LEGACY = "claimed"
    COMPLETED_LEGACY = "completed"
    EXPIRED_LEGACY = "expired"

class TransactionTypeEnum(str, enum.Enum):
    CREDIT = "CREDIT"
    DEBIT = "DEBIT"


class PickupStatusEnum(str, enum.Enum):
    BOOKED = "BOOKED"
    COMPLETED = "COMPLETED"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    phone_number = Column(String(15), unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), default=RoleEnum.CONSUMER, nullable=False)
    state = Column(String, nullable=False)
    address = Column(String, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    
    # Flash-Food Core Additions
    is_active = Column(Boolean, default=False)
    otp_code = Column(String(4), nullable=True)
    otp_created_at = Column(DateTime(timezone=True), nullable=True)
    otp_attempts = Column(Integer, default=0)
    wallet_balance = Column(Float, default=0.0)
    trust_score = Column(Integer, default=100)
    price_per_kg = Column(Float, nullable=True)

    listings = relationship("FoodListing", back_populates="vendor")
    orders = relationship("Order", back_populates="consumer")
    recycler_pickups = relationship("WastePickup", back_populates="recycler", foreign_keys="WastePickup.recycler_id")
    waste_pickups = relationship("WastePickup", back_populates="producer", foreign_keys="WastePickup.producer_id")

class FoodListing(Base):
    __tablename__ = "food_listings"

    id = Column(Integer, primary_key=True, index=True)
    vendor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(String)
    original_price = Column(Float, nullable=False)
    flash_price = Column(Float, nullable=False)
    delivery_fee = Column(Float, default=0.0)
    quantity = Column(Integer, default=1, nullable=False)
    expiry_time = Column(DateTime(timezone=True), nullable=False)
    is_active = Column(Boolean, default=True)
    image_url = Column(String, nullable=True)
    
    # PostGIS point for location - SRID 4326 is standard longitude/latitude
    location = Column(Geography(geometry_type='POINT', srid=4326), nullable=False)
    
    vendor = relationship("User", back_populates="listings")
    orders = relationship("Order", back_populates="listing")

class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    consumer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    listing_id = Column(Integer, ForeignKey("food_listings.id"), nullable=False)
    status = Column(Enum(OrderStatusEnum), default=OrderStatusEnum.RESERVED, nullable=False)
    pickup_code = Column(String(6), nullable=False)
    claim_code = Column(String(6), nullable=False) # Maps to pickup_code
    delivery_address = Column(String, nullable=True)
    
    # Dual-Mode Geolocator Extensions
    delivery_type = Column(String, nullable=True) # 'live' or 'manual'
    delivery_address_name = Column(String, nullable=True)
    delivery_lat = Column(Float, nullable=True)
    delivery_lng = Column(Float, nullable=True)
    
    consumer_phone = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    consumer = relationship("User", back_populates="orders")
    listing = relationship("FoodListing", back_populates="orders")

class WalletTransaction(Base):
    __tablename__ = "wallet_transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount = Column(Float, nullable=False)
    transaction_type = Column(Enum(TransactionTypeEnum), nullable=False)
    reference = Column(String, nullable=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    
    user = relationship("User", backref="transactions")


class WastePickup(Base):
    __tablename__ = "waste_pickups"

    id = Column(Integer, primary_key=True, index=True)
    producer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    recycler_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    claim_code = Column(String(6), nullable=False)
    distance_km = Column(Float, default=0.0, nullable=False)
    weight_kg = Column(Float, nullable=True)
    payout_amount = Column(Float, nullable=True)
    status = Column(Enum(PickupStatusEnum), default=PickupStatusEnum.BOOKED, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)

    producer = relationship("User", foreign_keys=[producer_id], back_populates="waste_pickups")
    recycler = relationship("User", foreign_keys=[recycler_id], back_populates="recycler_pickups")
