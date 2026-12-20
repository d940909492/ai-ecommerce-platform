from datetime import timedelta
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.deps import get_current_user, get_db
from app.models import (Address, Cart, CartItem, Inventory, Order, OrderItem,
                        Product, ProductVariant, StockReservation, User)
from app.order_service import (RESERVATION_MINUTES, add_status, build_order,
                               expire_stale_orders, release_order, utcnow)
from app.pricing import compute_totals
from app.schemas import CheckoutIn, OrderOut

router = APIRouter(tags=["checkout"])

@router.post("/checkout", response_model=OrderOut, status_code=201)
def checkout(
    body: CheckoutIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    expire_stale_orders(db)

    address = db.scalar(
        select(Address).where(Address.id == body.address_id, Address.user_id == user.id)
    )
    if not address:
        raise HTTPException(status_code=404, detail="Address not found")

    cart = db.scalar(select(Cart).where(Cart.user_id == user.id))
    rows = []
    if cart:
        rows = db.execute(
            select(CartItem, ProductVariant, Product)
            .join(ProductVariant, ProductVariant.id == CartItem.variant_id)
            .join(Product, Product.id == ProductVariant.product_id)
            .where(CartItem.cart_id == cart.id)
            .order_by(CartItem.variant_id)
        ).all()
    if not rows:
        raise HTTPException(status_code=400, detail="Your cart is empty")

    for old in db.scalars(
        select(Order).where(Order.user_id == user.id, Order.status == "pending_payment")
    ).all():
        release_order(db, old, "cancelled")

    variant_ids = [variant.id for _, variant, _ in rows]
    inventory = {
        inv.variant_id: inv
        for inv in db.scalars(
            select(Inventory)
            .where(Inventory.variant_id.in_(variant_ids))
            .order_by(Inventory.variant_id)
            .with_for_update()
        )
    }

    for item, variant, product in rows:
        inv = inventory.get(variant.id)
        available = inv.quantity_available - inv.quantity_reserved if inv else 0
        if product.status != "active":
            db.rollback()
            raise HTTPException(status_code=409, detail=f"{product.name} is no longer available")
        if item.quantity > available:
            db.rollback()
            detail = (
                f"{product.name} is sold out"
                if available <= 0
                else f"{product.name}: only {available} available"
            )
            raise HTTPException(status_code=409, detail=detail)

    lines = []
    subtotal = Decimal("0.00")
    for item, variant, product in rows:
        unit = variant.price_override if variant.price_override is not None else product.price
        subtotal += unit * item.quantity
        lines.append((item, variant, product, unit))

    shipping, tax, total = compute_totals(subtotal)
    expires_at = utcnow() + timedelta(minutes=RESERVATION_MINUTES)
    order = Order(
        user_id=user.id,
        status="pending_payment",
        subtotal=subtotal,
        shipping=shipping,
        tax=tax,
        total=total,
        shipping_address={
            "full_name": address.full_name,
            "line1": address.line1,
            "line2": address.line2,
            "city": address.city,
            "state": address.state,
            "postal_code": address.postal_code,
            "country": address.country,
            "phone": address.phone,
        },
        expires_at=expires_at,
    )
    db.add(order)
    db.flush()

    for item, variant, product, unit in lines:
        label = ", ".join(filter(None, [variant.color, variant.size])) or None
        db.add(
            OrderItem(
                order_id=order.id,
                variant_id=variant.id,
                product_name=product.name,
                variant_label=label,
                unit_price=unit,
                quantity=item.quantity,
            )
        )
        db.add(
            StockReservation(
                order_id=order.id,
                variant_id=variant.id,
                quantity=item.quantity,
                expires_at=expires_at,
            )
        )
        inventory[variant.id].quantity_reserved += item.quantity

    add_status(db, order, "pending_payment")
    db.commit()
    db.refresh(order)
    return build_order(db, order)

def get_own_order(db: Session, user: User, order_id: int) -> Order:
    order = db.scalar(select(Order).where(Order.id == order_id, Order.user_id == user.id))
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.get("/orders/{order_id}", response_model=OrderOut)
def read_order(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    expire_stale_orders(db)
    return build_order(db, get_own_order(db, user, order_id))

@router.post("/orders/{order_id}/cancel", response_model=OrderOut)
def cancel_order(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = get_own_order(db, user, order_id)
    if order.status != "pending_payment":
        raise HTTPException(status_code=409, detail="Only unpaid orders can be cancelled here")
    release_order(db, order, "cancelled")
    db.commit()
    db.refresh(order)
    return build_order(db, order)