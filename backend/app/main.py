from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_workflows import router as workflows_router
from app.api.routes_auth import router as auth_router
from app.api.routes_memory import router as memory_router
from app.config import get_settings
from app.database.base import Base
from app.database.session import engine

settings = get_settings()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables (In production, use Alembic)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield

app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix=settings.api_v1_prefix)
app.include_router(workflows_router, prefix=settings.api_v1_prefix)
app.include_router(memory_router, prefix=settings.api_v1_prefix)

@app.get("/api/v1/health")
async def health() -> dict:
    return {"status": "ok", "env": settings.app_env, "llm": settings.llm_provider}