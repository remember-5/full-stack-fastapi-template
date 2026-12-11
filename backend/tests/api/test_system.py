import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import settings
from app.main import app


@pytest.mark.parametrize(
    ("path", "expected"),
    [("/health-check", True), ("/ping", {"message": "pong"})],
)
async def test_system_endpoint(path: str, expected: bool | dict[str, str]) -> None:
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get(f"{settings.API_V1_STR}/system{path}")
    assert response.status_code == 200
    assert response.json() == expected
