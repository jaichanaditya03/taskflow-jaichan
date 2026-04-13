"""
FastAPI dependency injection: database sessions and current-user extraction.
"""

import uuid

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import UnauthorizedError, decode_access_token
from app.db.session import async_session_factory
from app.models.models import User

# auto_error=False → we handle missing tokens ourselves to return our 401 format
bearer_scheme = HTTPBearer(auto_error=False)


async def get_db() -> AsyncSession:  # type: ignore[misc]
    """Yield an async database session, closing it after the request."""
    async with async_session_factory() as session:
        yield session


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Extract and validate the Bearer JWT, returning the authenticated User.

    Raises ``UnauthorizedError`` (HTTP 401) for any auth failure.
    """
    if credentials is None:
        raise UnauthorizedError()

    user_id_str = decode_access_token(credentials.credentials)
    if user_id_str is None:
        raise UnauthorizedError()

    try:
        user_uuid = uuid.UUID(user_id_str)
    except ValueError:
        raise UnauthorizedError()

    result = await db.execute(select(User).where(User.id == user_uuid))
    user = result.scalar_one_or_none()
    if user is None:
        raise UnauthorizedError()

    return user
