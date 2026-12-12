from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Query, status

from app.core.database import SessionDep
from app.modules.auth.dependencies import CurrentUser
from app.modules.users import service
from app.modules.users.dependencies import (
    DeletableUserDep,
    ManagedUserDep,
    SuperuserDep,
    VisibleUserDep,
    get_current_active_superuser,
)
from app.modules.users.emails import send_new_account_email
from app.modules.users.exceptions import SuperuserSelfDeletionForbidden
from app.modules.users.models import User
from app.modules.users.schemas import (
    UpdatePassword,
    UserCreate,
    UserListParams,
    UserMessage,
    UserPublic,
    UserRegister,
    UsersPublic,
    UserUpdate,
    UserUpdateMe,
)

router = APIRouter(prefix="/users", tags=["users"])


@router.get(
    "/",
    dependencies=[Depends(get_current_active_superuser)],
    response_model=UsersPublic,
)
async def read_users(
    session: SessionDep,
    query: Annotated[UserListParams, Query()],
) -> UsersPublic:
    users, count = await service.list_users(session, query=query)
    return UsersPublic(
        data=[UserPublic.model_validate(user) for user in users],
        count=count,
    )


@router.post(
    "/",
    response_model=UserPublic,
    status_code=status.HTTP_201_CREATED,
)
async def create_user(
    session: SessionDep,
    user_in: UserCreate,
    current_user: SuperuserDep,
    background_tasks: BackgroundTasks,
) -> User:
    user = await service.create_user(session, user_in, actor_id=current_user.id)
    if user.is_active:
        background_tasks.add_task(send_new_account_email, user.email, user.username)
    return user


@router.patch("/me", response_model=UserPublic)
async def update_user_me(
    session: SessionDep,
    user_in: UserUpdateMe,
    current_user: CurrentUser,
) -> User:
    return await service.update_user_me(
        session,
        current_user,
        user_in,
        actor_id=current_user.id,
    )


@router.patch("/me/password", response_model=UserMessage)
async def update_password_me(
    session: SessionDep,
    body: UpdatePassword,
    current_user: CurrentUser,
) -> UserMessage:
    await service.change_password(
        session,
        current_user,
        current_password=body.current_password,
        new_password=body.new_password,
        actor_id=current_user.id,
    )
    return UserMessage(message="Password updated successfully")


@router.get("/me", response_model=UserPublic)
async def read_user_me(current_user: CurrentUser) -> User:
    return current_user


@router.delete("/me", response_model=UserMessage)
async def delete_user_me(session: SessionDep, current_user: CurrentUser) -> UserMessage:
    if current_user.is_superuser:
        raise SuperuserSelfDeletionForbidden()
    await service.delete_user(session, current_user)
    return UserMessage(message="User deleted successfully")


@router.post(
    "/signup",
    response_model=UserPublic,
    status_code=status.HTTP_201_CREATED,
)
async def register_user(session: SessionDep, user_in: UserRegister) -> User:
    return await service.register_user(session, user_in)


@router.get("/{user_id}", response_model=UserPublic)
async def read_user_by_id(
    user: VisibleUserDep,
) -> User:
    return user


@router.patch(
    "/{user_id}",
    response_model=UserPublic,
)
async def update_user(
    session: SessionDep,
    user: ManagedUserDep,
    user_in: UserUpdate,
    current_user: SuperuserDep,
) -> User:
    return await service.update_user(
        session,
        user,
        user_in,
        actor_id=current_user.id,
    )


@router.delete("/{user_id}", response_model=UserMessage)
async def delete_user(session: SessionDep, user: DeletableUserDep) -> UserMessage:
    await service.delete_user(session, user)
    return UserMessage(message="User deleted successfully")
