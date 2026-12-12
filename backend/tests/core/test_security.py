from threading import get_ident
from unittest.mock import patch

from app.core import security


async def test_password_operations_run_off_event_loop() -> None:
    loop_thread = get_ident()

    def hash_password(_password: str) -> str:
        assert get_ident() != loop_thread
        return "hashed"

    def verify_password(_password: str, _hashed_password: str) -> bool:
        assert get_ident() != loop_thread
        return True

    with (
        patch.object(security.password_hash, "hash", hash_password),
        patch.object(security.password_hash, "verify", verify_password),
    ):
        hashed = await security.get_password_hash("password")
        assert await security.verify_password("password", hashed) is True
