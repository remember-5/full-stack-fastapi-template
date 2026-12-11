import re
from unittest.mock import patch

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import verify_password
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


async def test_recovery_password_does_not_enumerate_users(client: AsyncClient) -> None:
    with patch("app.modules.auth.service.send_email") as send_email:
        response = await client.post(
            f"{settings.API_V1_STR}/password-recovery/missing@example.com",
        )

    send_email.assert_not_called()
    assert response.status_code == 200
    assert response.json() == {
        "message": "If that email is registered, we sent a password recovery link"
    }


async def test_reset_password_from_recovery_email(
    client: AsyncClient, db: AsyncSession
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
    with patch("app.modules.auth.service.send_email") as send_email:
        recovery = await client.post(f"{settings.API_V1_STR}/password-recovery/{email}")

    assert recovery.status_code == 200
    assert recovery.json() == {
        "message": "If that email is registered, we sent a password recovery link"
    }
    send_email.assert_called_once()
    email_args = send_email.call_args.kwargs
    assert email_args["email_to"] == email
    reset_link_prefix = re.escape(f"{settings.FRONTEND_HOST}/reset-password?token=")
    reset_link = re.search(
        rf'href="{reset_link_prefix}([^"]+)"', email_args["html_content"]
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
    verified, _ = verify_password(new_password, user.hashed_password)
    assert verified


async def test_reset_password_invalid_token(client: AsyncClient) -> None:
    response = await client.post(
        f"{settings.API_V1_STR}/reset-password/",
        json={"new_password": "changethis", "token": "invalid"},
    )
    assert response.status_code == 400
    assert response.json()["code"] == "AUTH_INVALID_TOKEN"
