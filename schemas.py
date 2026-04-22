from pydantic import BaseModel, model_validator
from datetime import datetime
from typing import Optional
from models import RoleEnum, OrderStatusEnum, TransactionTypeEnum, PickupStatusEnum

class UserCreate(BaseModel):
    username: str
    full_name: str
    email: str
    phone_number: str
    password: str
    confirm_password: str
    role: RoleEnum = RoleEnum.CONSUMER
    state: str
    address: Optional[str] = None
    price_per_kg: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    @model_validator(mode='after')
    def check_passwords_match(self) -> 'UserCreate':
        if self.password != self.confirm_password:
            raise ValueError('Passwords do not match')
        if self.role == RoleEnum.RECYCLER and (self.price_per_kg is None or self.price_per_kg <= 0):
            raise ValueError('Buying price per KG must be greater than zero for recyclers')
        return self

class UserResponse(BaseModel):
    id: int
    username: str
    full_name: str
    email: str
    phone_number: str
    role: RoleEnum
    state: str
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    is_active: bool
    wallet_balance: float
    trust_score: int
    price_per_kg: Optional[float] = None
    can_recycle: bool = False

    class Config:
        from_attributes = True

class OTPVerify(BaseModel):
    phone_number: str
    otp_code: str

class ListingCreate(BaseModel):
    title: str
    description: Optional[str] = None
    original_price: float
    flash_price: float
    delivery_fee: float = 0.0
    quantity: int = 1
    expiry_time: datetime
    longitude: float = 3.3792
    latitude: float = 6.5244
    image_url: Optional[str] = None

class ListingResponse(BaseModel):
    id: int
    vendor_id: int
    title: str
    original_price: float
    flash_price: float
    delivery_fee: float
    quantity: int
    expiry_time: datetime
    is_active: bool
    image_url: Optional[str] = None
    distance_km: Optional[float] = None
    vendor_name: Optional[str] = None

    class Config:
        from_attributes = True

class OrderCreate(BaseModel):
    listing_id: int

class OrderClaimPayload(BaseModel):
    delivery_type: str = 'live'
    delivery_address_name: Optional[str] = None
    delivery_lat: Optional[float] = None
    delivery_lng: Optional[float] = None

class VerifyClaimRequest(BaseModel):
    order_id: int
    claim_code: str

class OrderResponse(BaseModel):
    id: int
    consumer_id: int
    listing_id: int
    status: OrderStatusEnum
    pickup_code: str
    claim_code: str
    delivery_address: Optional[str] = None
    delivery_type: Optional[str] = None
    delivery_address_name: Optional[str] = None
    delivery_lat: Optional[float] = None
    delivery_lng: Optional[float] = None
    consumer_phone: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

class VendorOrderResponse(BaseModel):
    id: int
    consumer_id: int
    listing_id: int
    status: OrderStatusEnum
    pickup_code: str
    claim_code: str
    created_at: datetime
    delivery_address: Optional[str] = None
    delivery_type: Optional[str] = None
    delivery_address_name: Optional[str] = None
    delivery_lat: Optional[float] = None
    delivery_lng: Optional[float] = None
    consumer_phone: Optional[str] = None
    consumer_name: str
    listing_title: str
    total_earnings: float
    delivery_fee: float

    class Config:
        from_attributes = True

class ConsumerOrderResponse(BaseModel):
    id: int
    listing_id: int
    status: OrderStatusEnum
    claim_code: str
    created_at: datetime
    expiry_time: datetime
    delivery_lat: Optional[float] = None
    delivery_lng: Optional[float] = None
    vendor_name: str
    food_title: str
    listing_title: str
    total_cost: float

    class Config:
        from_attributes = True

class DepositRequest(BaseModel):
    amount: float


class ImageUploadResponse(BaseModel):
    image_url: str


class UserProfileUpdate(BaseModel):
    price_per_kg: Optional[float] = None


class RecyclerPickupResponse(BaseModel):
    id: int
    producer_name: str
    distance_km: float
    claim_code: str
    status: PickupStatusEnum
    weight_kg: Optional[float] = None
    payout_amount: Optional[float] = None
    created_at: datetime
    completed_at: Optional[datetime] = None


class RecyclerPickupVerifyRequest(BaseModel):
    pickup_id: int
    claim_code: str
    weight_kg: float


class RecyclerDashboardResponse(BaseModel):
    id: int
    full_name: str
    wallet_balance: float
    price_per_kg: float
    can_recycle: bool


class WalletBalanceResponse(BaseModel):
    id: int
    wallet_balance: float
    price_per_kg: float
    can_recycle: bool


class RecyclerNearbyResponse(BaseModel):
    id: int
    full_name: str
    price_per_kg: float
    distance_km: float


class RecycleOrderCreateRequest(BaseModel):
    recycler_id: int


class RecycleOrderCreateResponse(BaseModel):
    id: int
    claim_code: str
    recycler_name: str
    price_per_kg: float
    distance_km: float
    status: PickupStatusEnum

class TransactionResponse(BaseModel):
    id: int
    user_id: int
    amount: float
    transaction_type: TransactionTypeEnum
    reference: str
    timestamp: datetime

    class Config:
        from_attributes = True
