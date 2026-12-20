from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session
from app.deps import get_current_user, get_db
from app.models import Address, User
from app.schemas import AddressIn, AddressOut, AddressUpdate

router = APIRouter(prefix="/addresses", tags=["addresses"])

MAX_ADDRESSES = 10

def get_own(db: Session, user: User, address_id: int) -> Address:
    address = db.scalar(
        select(Address).where(Address.id == address_id, Address.user_id == user.id)
    )
    if not address:
        raise HTTPException(status_code=404, detail="Address not found")
    return address

def make_default(db: Session, user_id: int, address: Address) -> None:
    db.execute(
        update(Address)
        .where(Address.user_id == user_id, Address.id != address.id)
        .values(is_default=False)
    )
    address.is_default = True

@router.get("", response_model=list[AddressOut])
def list_addresses(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(
        select(Address)
        .where(Address.user_id == user.id)
        .order_by(Address.is_default.desc(), Address.id)
    ).all()

@router.post("", response_model=AddressOut, status_code=201)
def create_address(
    body: AddressIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    count = db.scalar(
        select(func.count()).select_from(Address).where(Address.user_id == user.id)
    )
    if count >= MAX_ADDRESSES:
        raise HTTPException(status_code=400, detail="Address limit reached")

    data = body.model_dump(exclude={"is_default"})
    data["state"] = data["state"].upper()
    address = Address(user_id=user.id, is_default=False, **data)
    db.add(address)
    db.flush()
    if body.is_default or count == 0:
        make_default(db, user.id, address)
    db.commit()
    db.refresh(address)
    return address

@router.patch("/{address_id}", response_model=AddressOut)
def update_address(
    address_id: int,
    body: AddressUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    address = get_own(db, user, address_id)
    data = body.model_dump(exclude_unset=True)
    make_it_default = data.pop("is_default", None)

    for key, value in data.items():
        if value is None and key not in ("line2", "phone"):
            continue
        setattr(address, key, value.upper() if key == "state" else value)
    if make_it_default:
        make_default(db, user.id, address)
    db.commit()
    db.refresh(address)
    return address

@router.delete("/{address_id}", status_code=204)
def delete_address(
    address_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    address = get_own(db, user, address_id)
    was_default = address.is_default
    db.delete(address)
    db.flush()
    if was_default:
        newest = db.scalar(
            select(Address).where(Address.user_id == user.id).order_by(Address.id.desc()).limit(1)
        )
        if newest:
            newest.is_default = True
    db.commit()
    return Response(status_code=204)