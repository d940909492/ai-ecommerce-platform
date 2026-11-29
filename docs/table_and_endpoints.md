# Tables and Endpoints Plan (for now)

## Tables

**Users and accounts**

- users: id, email, password_hash, role, stripe_customer_id, created_at
- addresses: id, user_id, line1, city, postal_code, country, is_default

**Catalog**

- categories: id, name, parent_id
- brands: id, name
- products: id, name, description, brand_id, category_id, price, status, attributes (JSONB), embedding (vector)
- product_variants: id, product_id, sku, size, color, price_override
- reviews: id, user_id, product_id, rating, text

**Inventory**

- inventory: variant_id, quantity_available, quantity_reserved, updated_at
- stock_reservations: id, variant_id, user_id, quantity, expires_at

**Cart**

- carts: id, user_id (or session_id for guests)
- cart_items: id, cart_id, variant_id, quantity

**Orders and payments**

- orders: id, user_id, status, total, payment_intent_id, shipping_address (snapshot)
- order_items: id, order_id, variant_id, unit_price (snapshot), quantity
- order_status_history: id, order_id, status, created_at
- payments: id, order_id, provider, status, amount, raw_event_id
- shipments: id, order_id, carrier, tracking_number

**AI**

- user_events: id, user_id/session_id, product_id, event_type, created_at, metadata
- recommendations: user_id, product_id, score, model_version, generated_at

Order statuses: pending, paid, processing, shipped, delivered, cancelled, refunded, payment_failed

## Endpoints

**Auth**

- POST /auth/register
- POST /auth/login
- POST /auth/refresh
- POST /auth/logout

**Storefront**

- GET /products?q=&category=&brand=&minPrice=&maxPrice=&rating=&inStock=&sort=&cursor=
- GET /products/:id
- GET /products/:id/similar
- GET /categories
- GET /recommendations/me
- POST /events
- WebSocket: inventory:subscribe, inventory:update

**Cart**

- GET /cart
- POST /cart/items
- PATCH /cart/items/:id
- DELETE /cart/items/:id
- GET /recommendations/cart
- POST /checkout/session

**Account**

- GET /me
- PATCH /me
- GET /addresses
- POST /addresses
- PATCH /addresses/:id
- DELETE /addresses/:id

**Orders**

- GET /orders?status=&q=&cursor=
- GET /orders/:id
- POST /orders/:id/reorder
- POST /orders/:id/cancel

**Payments**

- POST /webhooks/stripe

## Build order (migrations)

1. users, categories, brands, products, product_variants, inventory
2. addresses, carts, cart_items, stock_reservations
3. orders, order_items, order_status_history, payments, shipments
4. reviews, user_events, recommendations
