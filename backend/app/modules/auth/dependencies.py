from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer

from app.core.config import settings
from app.core.database import SessionDep
from app.modules.auth import service
from app.modules.users.models import User


class LoginBearer(OAuth2PasswordBearer):
    def make_not_authenticated_error(self) -> HTTPException:
        error = super().make_not_authenticated_error()
        error.detail = "请先登录"
        return error


reusable_oauth2 = LoginBearer(
    tokenUrl=f"{settings.API_V1_STR}/login/access-token",
    scheme_name="OAuth2PasswordBearer",
)

TokenDep = Annotated[str, Depends(reusable_oauth2)]


async def get_current_user(session: SessionDep, token: TokenDep) -> User:
    return await service.get_user_from_token(session, token)


CurrentUser = Annotated[User, Depends(get_current_user)]
