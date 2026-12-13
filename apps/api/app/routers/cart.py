from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.deps import get_current_user, get_db
from app.models import Cart, CartItem, Inventory, Product, ProductVariant, User
from app.schemas import CartItemIn, CartItemOut, CartItemUpdate, CartOut

router = APIRouter(prefix="/cart", tags=["cart"])

def get_or_create_cart(db: Session, user: User) -> Cart:
    cart = db.scalar(select(Cart).where(Cart.user_id == user.id))
    if cart:
        return cart
    cart = Cart(user_id=user.id)
    db.add(cart)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        cart = db.scalar(select(Cart).where(Cart.user_id == user.id))
    else:
        db.refresh(cart)
    return cart

def available_stock(db: Session, variant_id: int) -> int:
    inv = db.get(Inventory, variant_id)
    return inv.quantity_available - inv.quantity_reserved if inv else 0

def check_stock(db: Session, variant_id: int, wanted: int) -> None:
    stock = available_stock(db, variant_id)
    if wanted > stock:
        detail = "Sold out" if stock <= 0 else f"Only {stock} available"
        raise HTTPException(status_code=409, detail=detail)

def build_cart(db: Session, cart: Cart) -> CartOut:
    rows = db.execute(
        select(CartItem, ProductVariant, Product, Inventory)
        .join(ProductVariant, ProductVariant.id == CartItem.variant_id)
        .join(Product, Product.id == ProductVariant.product_id)
        .outerjoin(Inventory, Inventory.variant_id == ProductVariant.id)
        .where(CartItem.cart_id == cart.id)
        .order_by(CartItem.id)
    ).all()
    items = []
    for item, variant, product, inv in rows:
        unit = variant.price_override if variant.price_override is not None else product.price
        stock = inv.quantity_available - inv.quantity_reserved if inv else 0
        issue = None
        if stock <= 0:
            issue = "sold_out"
        elif item.quantity > stock:
            issue = "low_stock"
        items.append(
            CartItemOut(
                id=item.id,
                variant_id=variant.id,
                product_id=product.id,
                name=product.name,
                color=variant.color,
                size=variant.size,
                unit_price=unit,
                quantity=item.quantity,
                line_total=unit * item.quantity,
                stock=stock,
                issue=issue,
            )
        )

    return CartOut(
        items=items,
        item_count=sum(i.quantity for i in items),
        subtotal=sum((i.line_total for i in items), start=0),
        has_issues=any(i.issue for i in items),
    )

def get_item(db: Session, cart: Cart, item_id: int) -> CartItem:
    item = db.scalar(
        select(CartItem).where(CartItem.id == item_id, CartItem.cart_id == cart.id)
    )
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")
    return item

@router.get("", response_model=CartOut)
def read_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return build_cart(db, get_or_create_cart(db, user))

@router.post("/items", response_model=CartOut)
def add_item(
    body: CartItemIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    variant = db.get(ProductVariant, body.variant_id)
    product = db.get(Product, variant.product_id) if variant else None
    if not variant or not product or product.status != "active":
        raise HTTPException(status_code=404, detail="Product not found")

    cart = get_or_create_cart(db, user)
    item = db.scalar(
        select(CartItem).where(
            CartItem.cart_id == cart.id, CartItem.variant_id == variant.id
        )
    )
    new_qty = (item.quantity if item else 0) + body.quantity
    check_stock(db, variant.id, new_qty)

    if item:
        item.quantity = new_qty
    else:
        db.add(CartItem(cart_id=cart.id, variant_id=variant.id, quantity=new_qty))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Please try again")
    return build_cart(db, cart)

@router.patch("/items/{item_id}", response_model=CartOut)
def update_item(
    item_id: int,
    body: CartItemUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = get_or_create_cart(db, user)
    item = get_item(db, cart, item_id)
    check_stock(db, item.variant_id, body.quantity)
    item.quantity = body.quantity
    db.commit()
    return build_cart(db, cart)

@router.delete("/items/{item_id}", response_model=CartOut)
def remove_item(
    item_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = get_or_create_cart(db, user)
    item = get_item(db, cart, item_id)
    db.delete(item)
    db.commit()
    return build_cart(db, cart)