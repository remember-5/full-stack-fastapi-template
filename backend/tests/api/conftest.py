from collections.abc import Iterator
from unittest.mock import MagicMock, patch

import pytest

from app.core.config import settings


@pytest.fixture(autouse=True)
def smtp_message() -> Iterator[MagicMock]:
    """Keep API tests independent of the developer's SMTP server."""
    with (
        patch.object(settings, "SMTP_HOST", "smtp.example.com"),
        patch.object(settings, "EMAILS_FROM_EMAIL", "noreply@example.com"),
        patch("app.core.email.Message") as message,
    ):
        yield message
