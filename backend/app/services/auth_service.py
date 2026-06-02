from __future__ import annotations

import httpx
from jose import JWTError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import BadRequestError, ConflictError, UnauthorizedError
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_access_token,
    decode_refresh_token,
    hash_password,
    revoke_all_user_tokens,
    revoke_refresh_token,
    verify_password,
)
from app.models.subscription import Plan, Subscription, SubscriptionStatus
from app.models.usage import UsageLimit
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.services.user_service import UserService

GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"
GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.user_service = UserService(db)

    def register(self, data: RegisterRequest) -> TokenResponse:
        existing = self.user_service.get_by_email(data.email)
        if existing:
            raise ConflictError("Email already registered")

        user = User(
            email=data.email.lower(),
            name=data.name,
            password_hash=hash_password(data.password),
            is_verified=False,
        )
        self.db.add(user)
        self.db.flush()

        self._create_default_subscription(user)
        self._create_usage_limit(user)

        self.db.commit()
        self.db.refresh(user)

        return self._issue_tokens(user)

    def login(self, data: LoginRequest) -> TokenResponse:
        user = self.user_service.get_by_email(data.email)
        if not user or not user.password_hash:
            raise UnauthorizedError("Invalid email or password")
        if not verify_password(data.password, user.password_hash):
            raise UnauthorizedError("Invalid email or password")
        if not user.is_active:
            raise UnauthorizedError("Account is deactivated")

        return self._issue_tokens(user)

    def refresh(self, refresh_token: str) -> TokenResponse:
        try:
            payload = decode_refresh_token(refresh_token)
        except JWTError as e:
            raise UnauthorizedError(str(e))

        user_id = payload.get("sub")
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user or not user.is_active:
            raise UnauthorizedError("User not found or deactivated")

        revoke_refresh_token(refresh_token)
        return self._issue_tokens(user)

    def logout(self, refresh_token: str) -> None:
        revoke_refresh_token(refresh_token)

    def logout_all(self, user_id: str) -> None:
        revoke_all_user_tokens(user_id)

    # ─── Google OAuth ────────────────────────────────────────────────────────

    def get_google_auth_url(self) -> str:
        if not settings.GOOGLE_CLIENT_ID:
            raise BadRequestError("Google OAuth is not configured")

        params = {
            "client_id": settings.GOOGLE_CLIENT_ID,
            "redirect_uri": settings.GOOGLE_REDIRECT_URI,
            "response_type": "code",
            "scope": "openid email profile",
            "access_type": "offline",
            "prompt": "select_account",
        }
        query = "&".join(f"{k}={v}" for k, v in params.items())
        return f"{GOOGLE_AUTH_URL}?{query}"

    def handle_google_callback(self, code: str) -> TokenResponse:
        if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
            raise BadRequestError("Google OAuth is not configured")

        google_user = self._exchange_google_code(code)
        google_id = google_user["sub"]
        email = google_user.get("email", "")
        name = google_user.get("name")
        avatar_url = google_user.get("picture")

        user = self.user_service.get_by_google_id(google_id)
        if user:
            if name and not user.name:
                user.name = name
            if avatar_url and not user.avatar_url:
                user.avatar_url = avatar_url
            self.db.add(user)
            self.db.commit()
            self.db.refresh(user)
            return self._issue_tokens(user)

        existing_by_email = self.user_service.get_by_email(email)
        if existing_by_email:
            existing_by_email.google_id = google_id
            if not existing_by_email.avatar_url:
                existing_by_email.avatar_url = avatar_url
            self.db.add(existing_by_email)
            self.db.commit()
            self.db.refresh(existing_by_email)
            return self._issue_tokens(existing_by_email)

        user = User(
            email=email.lower(),
            name=name,
            avatar_url=avatar_url,
            google_id=google_id,
            is_verified=True,
        )
        self.db.add(user)
        self.db.flush()

        self._create_default_subscription(user)
        self._create_usage_limit(user)

        self.db.commit()
        self.db.refresh(user)
        return self._issue_tokens(user)

    # ─── Private ─────────────────────────────────────────────────────────────

    def _issue_tokens(self, user: User) -> TokenResponse:
        return TokenResponse(
            access_token=create_access_token(str(user.id)),
            refresh_token=create_refresh_token(str(user.id)),
        )

    def _create_default_subscription(self, user: User) -> None:
        subscription = Subscription(
            user_id=user.id,
            plan=Plan.FREE,
            status=SubscriptionStatus.ACTIVE,
        )
        self.db.add(subscription)

    def _create_usage_limit(self, user: User) -> None:
        usage = UsageLimit(user_id=user.id, generation_count=0)
        self.db.add(usage)

    def _exchange_google_code(self, code: str) -> dict:
        with httpx.Client() as client:
            token_response = client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": settings.GOOGLE_CLIENT_ID,
                    "client_secret": settings.GOOGLE_CLIENT_SECRET,
                    "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                    "grant_type": "authorization_code",
                },
            )
            token_response.raise_for_status()
            access_token = token_response.json()["access_token"]

            user_response = client.get(
                GOOGLE_USERINFO_URL,
                headers={"Authorization": f"Bearer {access_token}"},
            )
            user_response.raise_for_status()
            return user_response.json()
