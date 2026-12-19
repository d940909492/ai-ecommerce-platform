from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Inventory, Order, OrderItem, OrderStatusHistory, StockReservation
from app.schemas import OrderItemOut, OrderOut

RESERVATION_MINUTES = 30

def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)

def add_status(db: Session, order: Order, status: str) -> None:
    db.add(OrderStatusHistory(order_id=order.id, status=status))

def release_order(db: Session, order: Order, new_status: str) -> None:
    """Give an order's reserved stock back and set its status. The caller commits."""
    reservations = db.scalars(
        select(StockReservation)
        .where(StockReservation.order_id == order.id)
        .order_by(StockReservation.variant_id)
    ).all()
    for r in reservations:
        inv = db.get(Inventory, r.variant_id, with_for_update=True)
        if inv:
            inv.quantity_reserved = max(0, inv.quantity_reserved - r.quantity)
        db.delete(r)
    order.status = new_status
    add_status(db, order, new_status)

def expire_stale_orders(db: Session) -> None:
    """Cancel unpaid orders whose 30 minutes ran out (a background job later)."""
    stale = db.scalars(
        select(Order)
        .where(Order.status == "pending_payment", Order.expires_at < utcnow())
        .with_for_update(skip_locked=True)
    ).all()
    for order in stale:
        release_order(db, order, "cancelled")
    if stale:
        db.commit()

def build_order(db: Session, order: Order) -> OrderOut:
    items = db.scalars(
        select(OrderItem).where(OrderItem.order_id == order.id).order_by(OrderItem.id)
    ).all()
    return OrderOut(
        id=order.id,
        status=order.status,
        subtotal=order.subtotal,
        shipping=order.shipping,
        tax=order.tax,
        total=order.total,
        expires_at=order.expires_at,
        created_at=order.created_at,
        shipping_address=order.shipping_address,
        items=[
            OrderItemOut(
                variant_id=i.variant_id,
                product_name=i.product_name,
                variant_label=i.variant_label,
                unit_price=i.unit_price,
                quantity=i.quantity,
                line_total=i.unit_price * i.quantity,
            )
            for i in items
        ],
    )