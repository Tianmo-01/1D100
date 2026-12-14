from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.db import init_db
from app.routers import admin, auth, profile


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="1D100 API", lifespan=lifespan)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(admin.router)


@app.get("/api/health")
def health():
    return {"ok": True}