import uuid

import pytest

from app.modules.auth import tokens
from app.modules.auth.exceptions import InvalidPasswordResetToken, InvalidToken


def test_access_token_cannot_reset_password() -> None:
    access_token = tokens.create_access_token(uuid.uuid4())
    with pytest.raises(InvalidPasswordResetToken):
        tokens.verify_password_reset_token(access_token)


def test_password_reset_token_cannot_authenticate() -> None:
    reset_token = tokens.create_password_reset_token("user@example.com")
    with pytest.raises(InvalidToken):
        tokens.decode_access_token(reset_token)
