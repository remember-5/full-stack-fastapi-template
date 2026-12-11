from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm

from app.core.database import SessionDep
from app.modules.auth import service
from app.modules.auth.schemas import AuthMessage, NewPassword, Token

router = APIRouter(tags=["login"])


@router.post("/login/access-token", response_model=Token)
async def login_access_token(
    session: SessionDep,
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
) -> Token:
    return await service.authenticate_for_token(
        session,
        email=form_data.username,
        password=form_data.password,
    )


@router.post("/password-recovery/{email}", response_model=AuthMessage)
async def recover_password(email: str, session: SessionDep) -> AuthMessage:
    await service.recover_password(session, email=email)
    return AuthMessage(
        message="If that email is registered, we sent a password recovery link"
    )


@router.post("/reset-password/", response_model=AuthMessage)
async def reset_password(session: SessionDep, body: NewPassword) -> AuthMessage:
    await service.reset_password(
        session,
        token=body.token,
        new_password=body.new_password,
    )
    return AuthMessage(message="Password updated successfully")
