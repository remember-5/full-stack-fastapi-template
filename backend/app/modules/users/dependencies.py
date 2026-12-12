import uuid
from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import SessionDep
from app.modules.auth.dependencies import CurrentUser
from app.modules.users import service
from app.modules.users.exceptions import (
    SuperuserSelfDeletionForbidden,
    UserForbidden,
    UserNotFound,
)
from app.modules.users.models import User


async def get_current_active_superuser(current_user: CurrentUser) -> User:
    if not current_user.is_superuser:
        raise UserForbidden()
    return current_user


SuperuserDep = Annotated[User, Depends(get_current_active_superuser)]


async def _get_user_or_404(user_id: uuid.UUID, session: AsyncSession) -> User:
    user = await service.get_by_id(session, user_id)
    if user is None:
        raise UserNotFound()
    return user


async def get_managed_user(
    user_id: uuid.UUID, session: SessionDep, _admin: SuperuserDep
) -> User:
    return await _get_user_or_404(user_id, session)


ManagedUserDep = Annotated[User, Depends(get_managed_user)]


async def get_deletable_user(
    user_id: uuid.UUID, session: SessionDep, current_user: SuperuserDep
) -> User:
    if user_id == current_user.id:
        raise SuperuserSelfDeletionForbidden()
    return await _get_user_or_404(user_id, session)


DeletableUserDep = Annotated[User, Depends(get_deletable_user)]


async def get_visible_user(
    user_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> User:
    if user_id == current_user.id:
        return current_user
    if not current_user.is_superuser:
        raise UserForbidden()
    return await _get_user_or_404(user_id, session)


VisibleUserDep = Annotated[User, Depends(get_visible_user)]
