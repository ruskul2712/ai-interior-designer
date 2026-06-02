from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, EmailStr, HttpUrl, field_validator

from app.models.subscription import Plan, SubscriptionStatus


class SubscriptionInfo(BaseModel):
    plan: Plan
    status: SubscriptionStatus
    current_period_end: datetime | None = None
    is_pro: bool

    model_config = {"from_attributes": True}


class UsageLimitInfo(BaseModel):
    generation_count: int

    model_config = {"from_attributes": True}


class UserResponse(BaseModel):
    id: uuid.UUID
    email: EmailStr
    name: str | None = None
    avatar_url: str | None = None
    is_active: bool
    is_verified: bool
    created_at: datetime
    subscription: SubscriptionInfo | None = None
    usage_limit: UsageLimitInfo | None = None

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    name: str | None = None
    avatar_url: str | None = None

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str | None) -> str | None:
        if v is not None and not v.strip():
            raise ValueError("Name cannot be empty")
        return v


class UserPasswordUpdate(BaseModel):
    current_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v
