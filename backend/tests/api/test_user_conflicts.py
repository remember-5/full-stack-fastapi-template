import asyncio
from unittest.mock import patch

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core import database
from app.core.config import settings
from app.main import app
from app.modules.users import repository
from app.modules.users import service as users_service
from app.modules.users.models import User
from tests.utils.database import (
    migrate_test_database,
    temporary_test_database,
    verify_test_connection,
)


@pytest.mark.parametrize(
    ("field", "code"),
    [("email", "USER_EMAIL_EXISTS"), ("username", "USER_USERNAME_EXISTS")],
)
async def test_concurrent_signup(field: str, code: str) -> None:
    first = {"email": "one@example.com", "username": "one", "password": "password1"}
    second = {"email": "two@example.com", "username": "two", "password": "password2"}
    second[field] = first[field]
    ready = asyncio.Barrier(2)
    save = repository.save_user

    async def save_after_prechecks(
        session: AsyncSession, user: User, *, refresh: bool = False
    ) -> None:
        connection = await session.connection()
        await connection.run_sync(verify_test_connection, temp.name)
        await ready.wait()
        await save(session, user, refresh=refresh)

    # Both requests need independent transactions that can actually commit.
    with temporary_test_database() as temp:
        migrate_test_database(temp)
        engine = create_async_engine(temp.url)
        sessions = async_sessionmaker(engine, expire_on_commit=False)
        try:
            transport = ASGITransport(app=app, raise_app_exceptions=False)
            with (
                patch.object(database, "SessionLocal", sessions),
                patch.object(repository, "save_user", save_after_prechecks),
            ):
                async with (
                    AsyncClient(transport=transport, base_url="http://test") as client,
                    asyncio.timeout(10),
                ):
                    url = f"{settings.API_V1_STR}/users/signup"
                    responses = await asyncio.gather(
                        client.post(url, json=first), client.post(url, json=second)
                    )

            created, conflict = sorted(responses, key=lambda r: r.status_code)
            assert created.status_code == 201
            assert conflict.status_code == 409
            assert conflict.json()["code"] == code
            async with sessions() as session:
                assert await session.scalar(select(func.count()).select_from(User)) == 1
        finally:
            await engine.dispose()


async def test_update_email_conflict_after_precheck(
    client: AsyncClient, normal_user_token_headers: dict[str, str]
) -> None:
    with patch.object(users_service, "ensure_email_available", return_value=None):
        response = await client.patch(
            f"{settings.API_V1_STR}/users/me",
            headers=normal_user_token_headers,
            json={"email": settings.FIRST_SUPERUSER},
        )
    assert response.status_code == 409
    assert response.json()["code"] == "USER_EMAIL_EXISTS"
    current = await client.get(
        f"{settings.API_V1_STR}/users/me", headers=normal_user_token_headers
    )
    assert current.json()["email"] == settings.EMAIL_TEST_USER
