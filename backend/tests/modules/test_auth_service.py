from unittest.mock import patch

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.auth import service
from app.modules.auth.exceptions import InvalidCredentials
from app.modules.users import service as users_service
from tests.factories import make_user_create


async def test_login_does_not_modify_user(db: AsyncSession) -> None:
    data = make_user_create()
    user = await users_service.create_user(db, data)
    original = user.hashed_password, user.updated_at, user.updated_by_id

    token = await service.authenticate_for_token(
        db, email=data.email, password=data.password
    )

    assert await service.get_user_from_token(db, token.access_token) is user
    await db.refresh(user)
    assert (user.hashed_password, user.updated_at, user.updated_by_id) == original


async def test_unknown_user_still_verifies_password(db: AsyncSession) -> None:
    data = make_user_create()
    with (
        patch.object(service, "verify_password", return_value=False) as verify,
        pytest.raises(InvalidCredentials),
    ):
        await service.authenticate_for_token(
            db, email=data.email, password=data.password
        )
    verify.assert_awaited_once_with(data.password, service.DUMMY_HASH)
