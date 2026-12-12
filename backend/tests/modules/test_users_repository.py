import pytest
from psycopg.errors import UniqueViolation
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.users import repository
from app.modules.users.models import User


async def test_unrelated_unique_violation_is_not_a_user_conflict(
    db: AsyncSession,
) -> None:
    existing_id = await db.scalar(select(User.id).limit(1))
    assert existing_id is not None
    duplicate = User(
        id=existing_id,
        email="duplicate_id@example.com",
        username="duplicate_id",
        hashed_password="unused",
    )
    with pytest.raises(IntegrityError) as error:
        await repository.save_user(db, duplicate)
    assert isinstance(error.value.orig, UniqueViolation)
    assert error.value.orig.diag.constraint_name == "users_pkey"
