from app.modules.users.schemas import UserCreate
from tests.utils.utils import random_email, random_lower_string, random_username


def make_user_create(*, email: str | None = None) -> UserCreate:
    return UserCreate(
        email=random_email() if email is None else email,
        username=random_username(),
        password=random_lower_string(),
        full_name="Test User",
    )
