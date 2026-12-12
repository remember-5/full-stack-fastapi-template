import re
from datetime import UTC, datetime, timedelta
from unittest.mock import MagicMock, patch

import jwt
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import verify_password
from app.main import app
from app.modules.auth.tokens import ALGORITHM, create_access_token
from app.modules.users import service as users_service
from app.modules.users.schemas import UserCreate
from tests.utils.utils import random_email, random_lower_string, random_username


async def test_get_access_token(
    client: AsyncClient,
) -> None:
    response = await client.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={
            "username": settings.FIRST_SUPERUSER,
            "password": settings.FIRST_SUPERUSER_PASSWORD,
        },
    )
    assert response.status_code == 200
    assert response.json()["access_token"]


async def test_get_access_token_incorrect_password(client: AsyncClient) -> None:
    response = await client.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={
            "username": settings.FIRST_SUPERUSER,
            "password": "incorrect",
        },
    )
    assert response.status_code == 400
    assert response.json()["code"] == "AUTH_INVALID_CREDENTIALS"
    assert response.json()["detail"] == "邮箱或密码不正确"


async def test_missing_access_token(client: AsyncClient) -> None:
    response = await client.get(f"{settings.API_V1_STR}/users/me")

    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == "Bearer"
    assert response.json() == {"detail": "请先登录"}


@pytest.mark.parametrize(
    "reason", ["malformed", "expired", "wrong_signature", "missing_exp", "invalid_sub"]
)
async def test_invalid_access_token(
    client: AsyncClient, db: AsyncSession, reason: str
) -> None:
    user = await users_service.get_by_email(db, settings.FIRST_SUPERUSER)
    assert user is not None
    token = "malformed"
    if reason == "expired":
        token = create_access_token(user.id, timedelta(seconds=-1))
    elif reason == "wrong_signature":
        token = jwt.encode(
            {"sub": str(user.id), "exp": datetime.now(UTC) + timedelta(minutes=5)},
            "x" * 64,
            algorithm=ALGORITHM,
        )
    elif reason == "missing_exp":
        token = jwt.encode(
            {"sub": str(user.id)}, settings.SECRET_KEY, algorithm=ALGORITHM
        )
    elif reason == "invalid_sub":
        token = jwt.encode(
            {"sub": "not-a-uuid", "exp": datetime.now(UTC) + timedelta(minutes=5)},
            settings.SECRET_KEY,
            algorithm=ALGORITHM,
        )

    response = await client.get(
        f"{settings.API_V1_STR}/users/me", headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == 'Bearer error="invalid_token"'
    assert response.json()["code"] == "AUTH_INVALID_TOKEN"
    assert response.json()["detail"] == "登录状态已失效，请重新登录"


async def test_disabled_account_rejects_existing_access_token(
    client: AsyncClient, db: AsyncSession, normal_user_token_headers: dict[str, str]
) -> None:
    user = await users_service.get_by_email(db, settings.EMAIL_TEST_USER)
    assert user is not None
    user.is_active = False
    await db.commit()

    response = await client.get(
        f"{settings.API_V1_STR}/users/me", headers=normal_user_token_headers
    )
    assert response.status_code == 401
    assert response.json()["code"] == "AUTH_INVALID_TOKEN"

    login = await client.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={"username": settings.EMAIL_TEST_USER, "password": "normalpassword"},
    )
    assert login.status_code == 400
    assert login.json()["code"] == "AUTH_INACTIVE_USER"
    assert login.json()["detail"] == "该账号已停用"


async def test_recovery_password_does_not_enumerate_users(
    client: AsyncClient, smtp_message: MagicMock
) -> None:
    response = await client.post(
        f"{settings.API_V1_STR}/password-recovery/missing@example.com",
    )

    smtp_message.assert_not_called()
    assert response.status_code == 200
    assert response.json() == {
        "message": "If that email is registered, we sent a password recovery link"
    }


async def test_password_recovery_without_smtp_is_uniform(
    client: AsyncClient, smtp_message: MagicMock
) -> None:
    url = f"{settings.API_V1_STR}/password-recovery"
    with patch.object(settings, "SMTP_HOST", None):
        missing = await client.post(f"{url}/missing@example.com")
        existing = await client.post(f"{url}/{settings.FIRST_SUPERUSER}")

    smtp_message.assert_not_called()
    assert existing.status_code == missing.status_code == 200
    assert existing.json() == missing.json()


@pytest.mark.usefixtures("client")  # Install the test session override.
async def test_recovery_delivery_failure_does_not_reveal_account(
    smtp_message: MagicMock,
) -> None:
    smtp_message.return_value.send.side_effect = TimeoutError("SMTP timeout")
    url = f"{settings.API_V1_STR}/password-recovery"
    # Observe the HTTP response even if the background task raises after it is sent.
    transport = ASGITransport(app=app, raise_app_exceptions=False)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        missing = await client.post(f"{url}/missing@example.com")
        existing = await client.post(f"{url}/{settings.FIRST_SUPERUSER}")

    smtp_message.return_value.send.assert_called_once()
    assert existing.status_code == missing.status_code == 200
    assert existing.json() == missing.json()


async def test_reset_password_from_recovery_email(
    client: AsyncClient, db: AsyncSession, smtp_message: MagicMock
) -> None:
    email = random_email()
    password = random_lower_string()
    new_password = random_lower_string()
    user = await users_service.create_user(
        db,
        UserCreate(
            email=email,
            username=random_username(),
            password=password,
            full_name="Test User",
        ),
    )
    recovery = await client.post(f"{settings.API_V1_STR}/password-recovery/{email}")

    assert recovery.status_code == 200
    assert recovery.json() == {
        "message": "If that email is registered, we sent a password recovery link"
    }
    smtp_message.return_value.send.assert_called_once()
    assert smtp_message.return_value.send.call_args.kwargs["to"] == email
    reset_link_prefix = re.escape(
        f"{settings.FRONTEND_HOST.rstrip('/')}/reset-password?token="
    )
    reset_link = re.search(
        rf'href="{reset_link_prefix}([^"]+)"', smtp_message.call_args.kwargs["html"]
    )
    assert reset_link is not None
    token = reset_link.group(1)

    response = await client.post(
        f"{settings.API_V1_STR}/reset-password/",
        json={"new_password": new_password, "token": token},
    )

    assert response.status_code == 200
    assert response.json() == {"message": "Password updated successfully"}

    await db.refresh(user)
    assert await verify_password(new_password, user.hashed_password)


@pytest.mark.parametrize("reason", ["malformed", "expired", "missing_sub"])
async def test_reset_password_invalid_token(client: AsyncClient, reason: str) -> None:
    token = "invalid"
    now = datetime.now(UTC)
    if reason == "expired":
        token = jwt.encode(
            {
                "sub": str(settings.FIRST_SUPERUSER),
                "nbf": now - timedelta(hours=2),
                "exp": now - timedelta(hours=1),
            },
            settings.SECRET_KEY,
            algorithm=ALGORITHM,
        )
    elif reason == "missing_sub":
        token = jwt.encode(
            {"nbf": now, "exp": now + timedelta(minutes=5)},
            settings.SECRET_KEY,
            algorithm=ALGORITHM,
        )
    response = await client.post(
        f"{settings.API_V1_STR}/reset-password/",
        json={"new_password": "changethis", "token": token},
    )
    assert response.status_code == 400
    assert response.json()["code"] == "AUTH_INVALID_TOKEN"
    assert response.json()["detail"] == "重置链接无效或已过期"
