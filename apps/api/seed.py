# this py file would fill empty database,then if something wrong happen, then this file would rebuild everything in second
# i ask ai to generated for me


import random
from decimal import Decimal

from app.db import SessionLocal
from app.models import Brand, Category, Inventory, Product, ProductVariant

random.seed(42)

CATEGORIES = {
    "Audio": {"Headphones": ["Wireless Headphones", "Studio Headphones"],
              "Speakers": ["Bluetooth Speaker", "Bookshelf Speaker"],
              "Earbuds": ["Earbuds", "Sport Earbuds"]},
    "Apparel": {"Shirts": ["Linen Shirt", "Oxford Shirt"],
                "Jackets": ["Rain Jacket", "Overshirt"],
                "Shoes": ["Trail Shoe", "Sneaker"]},
    "Home": {"Kitchen": ["Pour-Over Set", "Knife Set"],
             "Lighting": ["Desk Lamp", "Floor Lamp"],
             "Decor": ["Ceramic Vase", "Wall Clock"]},
    "Outdoor": {"Bags": ["Weekender Bag", "Backpack"],
                "Bottles": ["Insulated Bottle"],
                "Footwear": ["Hiking Boot"]},
    "Tech": {"Keyboards": ["Mechanical Keyboard"],
             "Monitors": ["Monitor 27in"],
             "Accessories": ["USB Hub", "Laptop Stand"]},
}
BRANDS = ["Aero", "Northwind", "Studio Co", "Halo", "Lumo", "Fieldwork", "Kite", "Oak & Iron"]
ADJECTIVES = ["Classic", "Pro", "Mini", "Air", "Essential", "Studio", "Trail", "Nova"]
COLORS = ["Black", "White", "Sand", "Blue", "Green", "Grey"]
SIZES = ["S", "M", "L", "XL"]
SIZED = {"Shirts", "Jackets", "Shoes", "Footwear"}
MATERIALS = ["cotton", "steel", "ceramic", "plastic", "leather", "aluminum"]

db = SessionLocal()
if db.query(Product).first():
    print("Already seeded, skipping.")
    raise SystemExit

brands = [Brand(name=n) for n in BRANDS]
db.add_all(brands)
db.flush()

leaf = []
for parent_name, subs in CATEGORIES.items():
    parent = Category(name=parent_name)
    db.add(parent)
    db.flush()
    for sub_name, nouns in subs.items():
        child = Category(name=sub_name, parent_id=parent.id)
        db.add(child)
        db.flush()
        leaf.append((child.id, sub_name, nouns))

for _ in range(300):
    cat_id, sub_name, nouns = random.choice(leaf)
    brand = random.choice(brands)
    name = f"{brand.name} {random.choice(ADJECTIVES)} {random.choice(nouns)}"
    product = Product(
        name=name,
        description=f"{name}. Quality build, designed for everyday use.",
        brand_id=brand.id,
        category_id=cat_id,
        price=Decimal(random.randint(1500, 24900)) / Decimal(100),
        attributes={"material": random.choice(MATERIALS)},
    )
    db.add(product)
    db.flush()

    for i, color in enumerate(random.sample(COLORS, random.randint(1, 3))):
        variant = ProductVariant(
            product_id=product.id,
            sku=f"SKU-{product.id}-{i}",
            color=color,
            size=random.choice(SIZES) if sub_name in SIZED else None,
        )
        db.add(variant)
        db.flush()
        roll = random.random()
        qty = 0 if roll < 0.08 else random.randint(1, 5) if roll < 0.23 else random.randint(6, 100)
        db.add(Inventory(variant_id=variant.id, quantity_available=qty))

db.commit()
print("Seeded 300 products.")