import uuid
from datetime import UTC, datetime, timedelta

import jwt
from jwt.exceptions import InvalidTokenError

from app.core.config import settings
from app.modules.auth.exceptions import InvalidPasswordResetToken, InvalidToken

ALGORITHM = "HS256"


def create_access_token(
    user_id: uuid.UUID, expires_delta: timedelta | None = None
) -> str:
    if expires_delta is None:
        expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode(
        {"sub": str(user_id), "exp": datetime.now(UTC) + expires_delta},
        settings.SECRET_KEY,
        algorithm=ALGORITHM,
    )


def create_password_reset_token(email: str) -> str:
    now = datetime.now(UTC)
    expires = now + timedelta(hours=settings.EMAIL_RESET_TOKEN_EXPIRE_HOURS)
    return jwt.encode(
        {"sub": email, "nbf": now, "exp": expires.timestamp()},
        settings.SECRET_KEY,
        algorithm=ALGORITHM,
    )


def _decode_subject(token: str) -> str:
    payload = jwt.decode(
        token,
        settings.SECRET_KEY,
        algorithms=[ALGORITHM],
        options={"require": ["sub", "exp"]},
    )
    subject = payload["sub"]
    if not isinstance(subject, str) or not subject:
        raise InvalidTokenError("Invalid subject")
    return subject


def decode_access_token(token: str) -> uuid.UUID:
    try:
        return uuid.UUID(_decode_subject(token))
    except (InvalidTokenError, ValueError) as exc:
        raise InvalidToken() from exc


def verify_password_reset_token(token: str) -> str:
    try:
        email = _decode_subject(token)
    except InvalidTokenError as exc:
        raise InvalidPasswordResetToken() from exc
    if "@" not in email:
        raise InvalidPasswordResetToken()
    return email
