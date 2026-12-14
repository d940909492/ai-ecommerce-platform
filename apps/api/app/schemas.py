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