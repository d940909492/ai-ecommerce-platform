from decimal import Decimal
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.deps import get_db
from app.models import Brand, Category, Inventory, Product, ProductVariant
from app.schemas import (BrandOut, CategoryOut, ProductDetail, ProductOut,
                         ProductPage, VariantOut)

router = APIRouter(tags=["catalog"])


def stock_status(stock: int) -> str:
    if stock <= 0:
        return "sold_out"
    return "low" if stock <= 5 else "in_stock"


def stock_subquery():
    """Total sellable stock per product (available minus reserved)."""
    return (
        select(
            ProductVariant.product_id.label("product_id"),
            func.coalesce(
                func.sum(Inventory.quantity_available - Inventory.quantity_reserved), 0
            ).label("stock"),
        )
        .join(Inventory, Inventory.variant_id == ProductVariant.id)
        .group_by(ProductVariant.product_id)
        .subquery()
    )


def default_variant_subquery():
    """Lowest-id variant that still has sellable stock, per product."""
    return (
        select(
            ProductVariant.product_id.label("product_id"),
            func.min(ProductVariant.id).label("variant_id"),
        )
        .join(Inventory, Inventory.variant_id == ProductVariant.id)
        .where(Inventory.quantity_available - Inventory.quantity_reserved > 0)
        .group_by(ProductVariant.product_id)
        .subquery()
    )


@router.get("/products", response_model=ProductPage)
def list_products(
    q: Optional[str] = None,
    category_id: Optional[int] = None,
    brand_id: Optional[int] = None,
    min_price: Optional[Decimal] = None,
    max_price: Optional[Decimal] = None,
    in_stock: bool = False,
    sort: Literal["newest", "price_asc", "price_desc", "name"] = "newest",
    limit: int = Query(12, ge=1, le=60),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    stock = stock_subquery()
    dv = default_variant_subquery()
    stock_col = func.coalesce(stock.c.stock, 0)

    stmt = (
        select(
            Product,
            Brand.name.label("brand_name"),
            Category.name.label("category_name"),
            stock_col.label("stock"),
            dv.c.variant_id.label("default_variant_id"),
        )
        .join(Category, Category.id == Product.category_id)
        .outerjoin(Brand, Brand.id == Product.brand_id)
        .outerjoin(stock, stock.c.product_id == Product.id)
        .outerjoin(dv, dv.c.product_id == Product.id)
        .where(Product.status == "active")
    )

    if q:
        stmt = stmt.where(Product.name.ilike(f"%{q}%"))
    if category_id:
        child_ids = db.scalars(
            select(Category.id).where(Category.parent_id == category_id)
        ).all()
        stmt = stmt.where(Product.category_id.in_([category_id, *child_ids]))
    if brand_id:
        stmt = stmt.where(Product.brand_id == brand_id)
    if min_price is not None:
        stmt = stmt.where(Product.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.price <= max_price)
    if in_stock:
        stmt = stmt.where(stock_col > 0)

    total = db.scalar(select(func.count()).select_from(stmt.subquery()))

    order = {
        "newest": Product.created_at.desc(),
        "price_asc": Product.price.asc(),
        "price_desc": Product.price.desc(),
        "name": Product.name.asc(),
    }[sort]
    rows = db.execute(stmt.order_by(order, Product.id).limit(limit).offset(offset)).all()

    items = [
        ProductOut(
            id=r.Product.id,
            name=r.Product.name,
            price=r.Product.price,
            brand=r.brand_name,
            category=r.category_name,
            stock=int(r.stock),
            stock_status=stock_status(int(r.stock)),
            default_variant_id=r.default_variant_id,
        )
        for r in rows
    ]
    return ProductPage(items=items, total=total, limit=limit, offset=offset)


@router.get("/products/{product_id}", response_model=ProductDetail)
def get_product(product_id: int, db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p or p.status != "active":
        raise HTTPException(status_code=404, detail="Product not found")

    brand = db.get(Brand, p.brand_id) if p.brand_id else None
    category = db.get(Category, p.category_id)
    rows = db.execute(
        select(ProductVariant, Inventory)
        .join(Inventory, Inventory.variant_id == ProductVariant.id)
        .where(ProductVariant.product_id == product_id)
        .order_by(ProductVariant.id)
    ).all()

    variants = [
        VariantOut(
            id=v.id, sku=v.sku, color=v.color, size=v.size,
            price=v.price_override or p.price,
            stock=inv.quantity_available - inv.quantity_reserved,
        )
        for v, inv in rows
    ]
    total_stock = sum(v.stock for v in variants)
    default_variant = next((v.id for v in variants if v.stock > 0), None)
    return ProductDetail(
        id=p.id, name=p.name, price=p.price,
        brand=brand.name if brand else None,
        category=category.name,
        stock=total_stock, stock_status=stock_status(total_stock),
        default_variant_id=default_variant,
        description=p.description, attributes=p.attributes, variants=variants,
    )


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    return db.scalars(select(Category).order_by(Category.name)).all()


@router.get("/brands", response_model=list[BrandOut])
def list_brands(db: Session = Depends(get_db)):
    return db.scalars(select(Brand).order_by(Brand.name)).all()