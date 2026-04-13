"""
Application configuration loaded from environment variables.

Required env vars:
  - JWT_SECRET: signing key for HS256 JWTs (no default — app fails fast if missing)

Optional env vars:
  - DATABASE_URL: async PostgreSQL connection string
  - JWT_ALGORITHM: JWT signing algorithm (default: HS256)
  - JWT_EXPIRE_HOURS: token lifetime in hours (default: 24)
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
    )

    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/taskflow"
    JWT_SECRET: str  # Required — must come from env, never hardcoded
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = 24


settings = Settings()
