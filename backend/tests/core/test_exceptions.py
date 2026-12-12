import json

import pytest
from fastapi import Request

from app.core.exceptions import AppException, app_exception_handler


def test_app_exception_uses_detail_as_log_message() -> None:
    assert str(AppException()) == "操作失败，请稍后重试。"
    assert str(AppException(detail="自定义错误")) == "自定义错误"


async def test_app_exception_handler_returns_error_response() -> None:
    response = await app_exception_handler(
        Request({"type": "http"}),
        AppException("自定义错误", code="CUSTOM_ERROR", status_code=418),
    )

    assert response.status_code == 418
    assert json.loads(bytes(response.body)) == {
        "detail": "自定义错误",
        "code": "CUSTOM_ERROR",
    }


async def test_app_exception_handler_reraises_unknown_exception() -> None:
    exc = RuntimeError("unexpected")

    with pytest.raises(RuntimeError, match="unexpected"):
        await app_exception_handler(Request({"type": "http"}), exc)
