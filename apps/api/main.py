from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import catalog

app = FastAPI(title="Shop API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(catalog.router)


@app.get("/health")
def health():
    return {"status": "ok"}