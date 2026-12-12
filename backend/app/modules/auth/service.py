import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import verify_password
from app.modules.auth import tokens
from app.modules.auth.exceptions import (
    AuthInactiveUser,
    InvalidCredentials,
    InvalidPasswordResetToken,
    InvalidToken,
)
from app.modules.auth.schemas import Token
from app.modules.users import service as users_service
from app.modules.users.models import User

# Verify a hash even when the email is unknown.
DUMMY_HASH = "$argon2id$v=19$m=65536,t=3,p=4$MjQyZWE1MzBjYjJlZTI0Yw$YTU4NGM5ZTZmYjE2NzZlZjY0ZWY3ZGRkY2U2OWFjNjk"


async def authenticate_for_token(
    session: AsyncSession,
    *,
    email: str,
    password: str,
) -> Token:
    user = await users_service.get_by_email(session, email)
    verified = await verify_password(
        password, user.hashed_password if user is not None else DUMMY_HASH
    )
    if user is None or not verified:
        raise InvalidCredentials()
    if not user.is_active:
        raise AuthInactiveUser()
    return Token(access_token=tokens.create_access_token(user.id))


async def get_user_from_token(session: AsyncSession, token: str) -> User:
    user_id = tokens.decode_access_token(token)
    user = await users_service.get_by_id(session, user_id)
    if user is None or not user.is_active:
        raise InvalidToken()
    return user


async def prepare_password_recovery(
    session: AsyncSession, *, email: str
) -> tuple[str, str] | None:
    if not settings.emails_enabled:
        return None
    user = await users_service.get_by_email(session, email)
    if user is None or not user.is_active:
        return None
    return user.email, tokens.create_password_reset_token(user.email)


async def reset_password(
    session: AsyncSession,
    *,
    token: str,
    new_password: str,
    actor_id: uuid.UUID | None = None,
) -> None:
    email = tokens.verify_password_reset_token(token)
    user = await users_service.get_by_email(session, email)
    if user is None:
        raise InvalidPasswordResetToken()
    if not user.is_active:
        raise AuthInactiveUser()
    await users_service.set_password(session, user, new_password, actor_id=actor_id)
