"""
Pytest fixtures for TaskFlow integration tests.

Sets JWT_SECRET and TEST_DATABASE_URL *before* app imports so
pydantic-settings picks them up.  Uses create_all / drop_all
instead of Alembic for speed.
"""

import asyncio
import os

# ── Env vars must be set before any app import ──────────────────────────
os.environ.setdefault("JWT_SECRET", "test-secret-do-not-use-in-production")
os.environ.setdefault(
    "DATABASE_URL",
    os.environ.get(
        "TEST_DATABASE_URL",
        "postgresql+asyncpg://postgres:postgres@localhost:5432/taskflow_test",
    ),
)

import pytest  # noqa: E402
import pytest_asyncio  # noqa: E402
from httpx import ASGITransport, AsyncClient  # noqa: E402
from sqlalchemy.ext.asyncio import (  # noqa: E402
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.deps import get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models.models import Base  # noqa: E402

# ── Test engine ─────────────────────────────────────────────────────────
_test_engine = create_async_engine(os.environ["DATABASE_URL"], echo=False)
_TestSession = async_sessionmaker(
    _test_engine, class_=AsyncSession, expire_on_commit=False
)


async def _override_get_db():
    async with _TestSession() as session:
        yield session


app.dependency_overrides[get_db] = _override_get_db


# ── Event loop (session-scoped so async fixtures share a single loop) ──
@pytest.fixture(scope="session")
def event_loop():
    policy = asyncio.get_event_loop_policy()
    loop = policy.new_event_loop()
    yield loop
    loop.close()


# ── Create/drop schema once per session ─────────────────────────────────
@pytest_asyncio.fixture(scope="session", autouse=True)
async def _bootstrap_tables():
    async with _test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with _test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await _test_engine.dispose()


# ── HTTP client ─────────────────────────────────────────────────────────
@pytest_asyncio.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
