"""User persistence operations within the caller's transaction."""

import uuid

from psycopg.errors import UniqueViolation
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.elements import ColumnElement

from app.modules.users.exceptions import (
    UserEmailAlreadyExists,
    UserUsernameAlreadyExists,
)
from app.modules.users.models import User
from app.modules.users.schemas import UserListParams


async def get_by_id(session: AsyncSession, user_id: uuid.UUID) -> User | None:
    return await session.get(User, user_id)


async def get_by_email(session: AsyncSession, email: str) -> User | None:
    result = await session.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()


async def get_by_username(session: AsyncSession, username: str) -> User | None:
    result = await session.execute(select(User).where(User.username == username))
    return result.scalar_one_or_none()


async def list_users(
    session: AsyncSession,
    *,
    query: UserListParams,
) -> tuple[list[User], int]:
    filters: list[ColumnElement[bool]] = []
    if query.username and (username := query.username.strip()):
        filters.append(User.username.icontains(username, autoescape=True))
    if query.email and (email := query.email.strip()):
        filters.append(User.email.icontains(email, autoescape=True))
    if query.is_active is not None:
        filters.append(User.is_active == query.is_active)
    if query.is_superuser is not None:
        filters.append(User.is_superuser == query.is_superuser)
    if query.created_after is not None:
        filters.append(User.created_at >= query.created_after)
    if query.created_before is not None:
        filters.append(User.created_at < query.created_before)

    count_result = await session.execute(
        select(func.count()).select_from(User).where(*filters)
    )
    count = count_result.scalar_one()
    sort_column = {
        "full_name": User.full_name,
        "username": User.username,
        "email": User.email,
        "is_active": User.is_active,
        "is_superuser": User.is_superuser,
        "created_at": User.created_at,
    }[query.sort_by]
    order = sort_column.asc() if query.sort_order == "asc" else sort_column.desc()
    result = await session.execute(
        select(User)
        .where(*filters)
        .order_by(order.nulls_last(), User.id.asc())
        .offset(query.skip)
        .limit(query.limit)
    )
    return list(result.scalars().all()), count


async def save_user(
    session: AsyncSession, user: User, *, refresh: bool = False
) -> None:
    session.add(user)
    try:
        await session.flush()
    except IntegrityError as exc:
        # Another transaction can claim the value after the service precheck.
        if isinstance(exc.orig, UniqueViolation):
            match exc.orig.diag.constraint_name:
                case "users_email_idx":
                    raise UserEmailAlreadyExists() from exc
                case "users_username_idx":
                    raise UserUsernameAlreadyExists() from exc
        raise
    if refresh:
        await session.refresh(user)


async def delete_user(session: AsyncSession, user: User) -> None:
    await session.delete(user)
    await session.flush()
