from fastapi import status

from app.core.exceptions import AppException
from app.modules.auth.constants import AuthErrorCode


class InvalidCredentials(AppException):
    status_code = status.HTTP_400_BAD_REQUEST
    detail = "邮箱或密码不正确"
    code = AuthErrorCode.INVALID_CREDENTIALS


class InvalidToken(AppException):
    status_code = status.HTTP_401_UNAUTHORIZED
    detail = "登录状态已失效，请重新登录"
    code = AuthErrorCode.INVALID_TOKEN
    headers = {"WWW-Authenticate": 'Bearer error="invalid_token"'}


class InvalidPasswordResetToken(AppException):
    status_code = status.HTTP_400_BAD_REQUEST
    detail = "重置链接无效或已过期"
    code = AuthErrorCode.INVALID_TOKEN


class AuthInactiveUser(AppException):
    status_code = status.HTTP_400_BAD_REQUEST
    detail = "该账号已停用"
    code = AuthErrorCode.INACTIVE_USER
