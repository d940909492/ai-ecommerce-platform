from decimal import Decimal
from typing import Optional
from pydantic import BaseModel

class ProductOut(BaseModel):
    id: int
    name: str
    price: Decimal
    brand: Optional[str]
    category: str
    stock: int
    stock_status: str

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