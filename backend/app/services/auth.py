import base64
import hashlib
import hmac
import json
import os
import time
from typing import Optional

from fastapi import Cookie, Depends, Header, HTTPException, status

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-in-production")
CREATOR_EMAIL = os.getenv("CREATOR_EMAIL", "creator@typeform.local")
CREATOR_PASSWORD = os.getenv("CREATOR_PASSWORD", "typeform123")
SESSION_TTL_SECONDS = int(os.getenv("SESSION_TTL_SECONDS", "86400"))
SESSION_COOKIE_NAME = "typeform_session"


def _sign(data: bytes) -> str:
    sig = hmac.new(SECRET_KEY.encode("utf-8"), data, hashlib.sha256).digest()
    return base64.urlsafe_b64encode(sig).decode("ascii")


def create_session_token(email: str) -> str:
    payload = json.dumps(
        {"sub": email, "exp": int(time.time()) + SESSION_TTL_SECONDS}
    ).encode("utf-8")
    b64 = base64.urlsafe_b64encode(payload).decode("ascii")
    return f"{b64}.{_sign(b64.encode('ascii'))}"


def verify_session_token(token: str) -> Optional[str]:
    try:
        b64, sig = token.split(".", 1)
        expected = _sign(b64.encode("ascii"))
        if not hmac.compare_digest(sig, expected):
            return None
        payload = json.loads(base64.urlsafe_b64decode(b64.encode("ascii")))
        if payload.get("exp", 0) < int(time.time()):
            return None
        return payload.get("sub")
    except Exception:
        return None


def verify_creator_credentials(email: str, password: str) -> bool:
    email_ok = hmac.compare_digest(email.strip().lower(), CREATOR_EMAIL.lower())
    pw_ok = hmac.compare_digest(password, CREATOR_PASSWORD)
    return email_ok and pw_ok


def require_creator(
    session_cookie: Optional[str] = Cookie(default=None, alias=SESSION_COOKIE_NAME),
    authorization: Optional[str] = Header(default=None),
) -> str:
    token = session_cookie
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization[7:].strip()

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    user = verify_session_token(token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session",
        )
    return user
