from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    app_name: str = "Agentic Mesh"
    app_secret_key: str = "dev-insecure-change-me"
    api_v1_prefix: str = "/api/v1"

    database_url: str = "postgresql+asyncpg://mesh:mesh@localhost:5432/mesh"
    redis_url: str = "redis://localhost:6379/0"
    qdrant_url: str = "http://localhost:6333"

    llm_provider: str = "mock"
    groq_api_key: str | None = None
    openai_api_key: str | None = None
    groq_model: str = "llama-3.3-70b-versatile"
    openai_model: str = "gpt-4o-mini"

    max_revisions: int = 2
    agent_timeout_seconds: int = 60


@lru_cache
def get_settings() -> Settings:
    return Settings()