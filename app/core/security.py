"""
Security utilities: password hashing, JWT management, custom exceptions.

Password hashing uses bcrypt with cost factor 12.
JWTs are HS256 with 24-hour expiry by default.
"""

from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)


# ---------------------------------------------------------------------------
# Custom application exceptions
# ---------------------------------------------------------------------------

class AppException(Exception):
    """Base exception for structured error responses."""

    def __init__(self, status_code: int, body: dict) -> None:
        self.status_code = status_code
        self.body = body


class ValidationError(AppException):
    """400 — field-level validation failure."""

    def __init__(self, fields: dict[str, str]) -> None:
        super().__init__(400, {"error": "validation failed", "fields": fields})


class UnauthorizedError(AppException):
    """401 — missing or invalid credentials."""

    def __init__(self) -> None:
        super().__init__(401, {"error": "unauthorized"})


class ForbiddenError(AppException):
    """403 — authenticated but not permitted."""

    def __init__(self) -> None:
        super().__init__(403, {"error": "forbidden"})


class NotFoundError(AppException):
    """404 — resource does not exist."""

    def __init__(self) -> None:
        super().__init__(404, {"error": "not found"})


# ---------------------------------------------------------------------------
# Password hashing (bcrypt, cost 12)
# ---------------------------------------------------------------------------

def hash_password(password: str) -> str:
    """Hash a plaintext password with bcrypt cost-12."""
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    """Verify a plaintext password against a bcrypt hash."""
    return pwd_context.verify(plain, hashed)


# ---------------------------------------------------------------------------
# JWT access tokens
# ---------------------------------------------------------------------------

def create_access_token(user_id: str) -> str:
    """Create a signed JWT with the user ID as the ``sub`` claim."""
    expire = datetime.now(timezone.utc) + timedelta(hours=settings.JWT_EXPIRE_HOURS)
    payload = {"sub": user_id, "exp": expire}
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> str | None:
    """Decode and validate a JWT, returning the ``sub`` claim or *None*."""
    try:
        payload = jwt.decode(
            token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM]
        )
        sub: str | None = payload.get("sub")
        return sub
    except JWTError:
        return None
