from fastapi import FastAPI

app = FastAPI(title="Shop API")

@app.get("/health")
def health():
    return {"status": "ok"}