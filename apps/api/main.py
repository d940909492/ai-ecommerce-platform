from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import account, addresses, auth, cart, catalog, checkout

app = FastAPI(title="Shop API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(catalog.router)
app.include_router(auth.router)
app.include_router(account.router)
app.include_router(cart.router)
app.include_router(addresses.router)
app.include_router(checkout.router)

@app.get("/health")
def health():
    return {"status": "ok"}