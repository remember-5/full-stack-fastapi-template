import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import verify_password
from app.modules.users import service as users_service
from app.modules.users.exceptions import UserEmailAlreadyExists
from app.modules.users.schemas import UserUpdate
from tests.factories import make_user_create
from tests.utils.utils import random_email, random_lower_string


async def test_create_user(db: AsyncSession) -> None:
    user_in = make_user_create()

    user = await users_service.create_user(db, user_in)

    assert user.email == str(user_in.email)
    assert user.username == user_in.username
    assert user.full_name == user_in.full_name
    assert user.hashed_password != user_in.password


async def test_create_user_rolls_back_when_later_write_fails(db: AsyncSession) -> None:
    user_in = make_user_create()

    with pytest.raises(UserEmailAlreadyExists):
        async with db.begin():
            await users_service.create_user(db, user_in)
            await users_service.create_user(db, make_user_create(email=user_in.email))

    assert await users_service.get_by_email(db, user_in.email) is None


async def test_create_user_sets_actor_audit_fields(db: AsyncSession) -> None:
    actor = await users_service.create_user(db, make_user_create())
    user = await users_service.create_user(db, make_user_create(), actor_id=actor.id)

    assert user.created_by_id == actor.id
    assert user.updated_by_id == actor.id


async def test_update_user(db: AsyncSession) -> None:
    user = await users_service.create_user(db, make_user_create())
    updated_email = random_email()
    updated = await users_service.update_user(
        db,
        user,
        UserUpdate(email=updated_email, full_name="Updated"),
    )
    assert updated.email == updated_email
    assert updated.full_name == "Updated"


async def test_update_user_sets_actor_and_updated_at(db: AsyncSession) -> None:
    actor = await users_service.create_user(db, make_user_create())
    user = await users_service.create_user(db, make_user_create())
    original_updated_at = user.updated_at

    updated = await users_service.update_user(
        db,
        user,
        UserUpdate(full_name="Audited"),
        actor_id=actor.id,
    )

    assert updated.updated_by_id == actor.id
    assert updated.updated_at != original_updated_at


async def test_admin_password_update_stores_a_verifiable_hash(db: AsyncSession) -> None:
    user = await users_service.create_user(db, make_user_create())
    password = random_lower_string()
    await users_service.update_user(db, user, UserUpdate(password=password))
    assert user.hashed_password != password
    assert await verify_password(password, user.hashed_password)
