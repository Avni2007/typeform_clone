import os
from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel

from app.services.auth import (
    SESSION_COOKIE_NAME,
    SESSION_TTL_SECONDS,
    create_session_token,
    require_creator,
    verify_creator_credentials,
)

router = APIRouter(prefix="/auth", tags=["Auth"])

IS_PROD = os.getenv("ENVIRONMENT", "development").lower() == "production"


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/login")
def login(payload: LoginRequest, response: Response):
    if not verify_creator_credentials(payload.email, payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    token = create_session_token(payload.email.strip().lower())
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="none" if IS_PROD else "lax",
        secure=IS_PROD,
        max_age=SESSION_TTL_SECONDS,
        path="/",
    )
    return {"email": payload.email.strip().lower(), "token": token}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        samesite="none" if IS_PROD else "lax",
        secure=IS_PROD,
    )
    return {"logged_out": True}


@router.get("/me")
def get_me(user: str = Depends(require_creator)):
    return {"email": user}
