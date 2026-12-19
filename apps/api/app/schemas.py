from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

class ProductOut(BaseModel):
    id: int
    name: str
    price: Decimal
    brand: Optional[str]
    category: str
    stock: int
    stock_status: str
    default_variant_id: Optional[int] = None

class ProductPage(BaseModel):
    items: list[ProductOut]
    total: int
    limit: int
    offset: int

class VariantOut(BaseModel):
    id: int
    sku: str
    color: Optional[str]
    size: Optional[str]
    price: Decimal
    stock: int

class ProductDetail(ProductOut):
    description: Optional[str]
    attributes: dict
    variants: list[VariantOut]

class CategoryOut(BaseModel):
    id: int
    name: str
    parent_id: Optional[int]

class BrandOut(BaseModel):
    id: int
    name: str

class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    role: str
    created_at: datetime

class CartItemIn(BaseModel):
    variant_id: int
    quantity: int = Field(1, ge=1, le=99)

class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1, le=99)

class CartItemOut(BaseModel):
    id: int
    variant_id: int
    product_id: int
    name: str
    color: Optional[str]
    size: Optional[str]
    unit_price: Decimal
    quantity: int
    line_total: Decimal
    stock: int
    issue: Optional[str]

class CartOut(BaseModel):
    items: list[CartItemOut]
    item_count: int
    subtotal: Decimal
    has_issues: bool

class AddressIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    full_name: str = Field(min_length=1, max_length=120)
    line1: str = Field(min_length=1, max_length=200)
    line2: Optional[str] = Field(None, max_length=200)
    city: str = Field(min_length=1, max_length=100)
    state: str = Field(pattern=r"^[A-Za-z]{2}$")
    postal_code: str = Field(pattern=r"^\d{5}(-\d{4})?$")
    phone: Optional[str] = Field(None, max_length=30)
    is_default: bool = False

class AddressUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    full_name: Optional[str] = Field(None, min_length=1, max_length=120)
    line1: Optional[str] = Field(None, min_length=1, max_length=200)
    line2: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, min_length=1, max_length=100)
    state: Optional[str] = Field(None, pattern=r"^[A-Za-z]{2}$")
    postal_code: Optional[str] = Field(None, pattern=r"^\d{5}(-\d{4})?$")
    phone: Optional[str] = Field(None, max_length=30)
    is_default: Optional[bool] = None

class AddressOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    full_name: str
    line1: str
    line2: Optional[str]
    city: str
    state: str
    postal_code: str
    country: str
    phone: Optional[str]
    is_default: bool

class CheckoutIn(BaseModel):
    address_id: int

class OrderItemOut(BaseModel):
    variant_id: int
    product_name: str
    variant_label: Optional[str]
    unit_price: Decimal
    quantity: int
    line_total: Decimal

class OrderOut(BaseModel):
    id: int
    status: str
    subtotal: Decimal
    shipping: Decimal
    tax: Decimal
    total: Decimal
    expires_at: Optional[datetime]
    created_at: datetime
    shipping_address: dict
    items: list[OrderItemOut]