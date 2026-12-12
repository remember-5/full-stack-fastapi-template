from fastapi import status

from app.core.exceptions import AppException
from app.modules.users.constants import UserErrorCode


class UserNotFound(AppException):
    status_code = status.HTTP_404_NOT_FOUND
    detail = "用户不存在"
    code = UserErrorCode.NOT_FOUND


class UserEmailAlreadyExists(AppException):
    status_code = status.HTTP_409_CONFLICT
    detail = "该邮箱已被注册"
    code = UserErrorCode.EMAIL_EXISTS


class UserUsernameAlreadyExists(AppException):
    status_code = status.HTTP_409_CONFLICT
    detail = "该用户名已被使用"
    code = UserErrorCode.USERNAME_EXISTS


class UserInactive(AppException):
    status_code = status.HTTP_400_BAD_REQUEST
    detail = "该账号已停用"
    code = UserErrorCode.INACTIVE


class UserForbidden(AppException):
    status_code = status.HTTP_403_FORBIDDEN
    detail = "您没有权限执行此操作。"
    code = UserErrorCode.FORBIDDEN


class SuperuserSelfDeletionForbidden(UserForbidden):
    detail = "超级管理员不能删除自己的账号"


class IncorrectPassword(AppException):
    status_code = status.HTTP_400_BAD_REQUEST
    detail = "当前密码不正确"
    code = UserErrorCode.INCORRECT_PASSWORD


class SamePassword(AppException):
    status_code = status.HTTP_400_BAD_REQUEST
    detail = "新密码不能与当前密码相同"
    code = UserErrorCode.SAME_PASSWORD
