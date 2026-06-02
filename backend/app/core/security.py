from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import redis
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

_redis_client: redis.Redis | None = None

REFRESH_TOKEN_PREFIX = "refresh_token:"


def _get_redis() -> redis.Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = redis.from_url(settings.redis_url, decode_responses=True)
    return _redis_client


# ─── Password ───────────────────────────────────────────────────────────────

def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


# ─── Access Token ───────────────────────────────────────────────────────────

def create_access_token(subject: str | Any) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    payload = {
        "sub": str(subject),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "type": "access",
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    if payload.get("type") != "access":
        raise JWTError("Invalid token type")
    return payload


# ─── Refresh Token ──────────────────────────────────────────────────────────

def create_refresh_token(subject: str | Any) -> str:
    jti = str(uuid.uuid4())
    expire = datetime.now(timezone.utc) + timedelta(
        days=settings.REFRESH_TOKEN_EXPIRE_DAYS
    )
    payload = {
        "sub": str(subject),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "jti": jti,
        "type": "refresh",
    }
    token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

    ttl = int(timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS).total_seconds())
    _get_redis().setex(f"{REFRESH_TOKEN_PREFIX}{jti}", ttl, str(subject))

    return token


def decode_refresh_token(token: str) -> dict[str, Any]:
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    if payload.get("type") != "refresh":
        raise JWTError("Invalid token type")

    jti = payload.get("jti")
    if not jti or not _get_redis().exists(f"{REFRESH_TOKEN_PREFIX}{jti}"):
        raise JWTError("Refresh token has been revoked")

    return payload


def revoke_refresh_token(token: str) -> None:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        jti = payload.get("jti")
        if jti:
            _get_redis().delete(f"{REFRESH_TOKEN_PREFIX}{jti}")
    except JWTError:
        pass


def revoke_all_user_tokens(user_id: str) -> None:
    r = _get_redis()
    pattern = f"{REFRESH_TOKEN_PREFIX}*"
    for key in r.scan_iter(pattern):
        if r.get(key) == user_id:
            r.delete(key)
