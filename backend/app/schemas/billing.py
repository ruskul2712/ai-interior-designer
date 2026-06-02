from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel

from app.models.subscription import Plan, SubscriptionStatus


class PlanFeatures(BaseModel):
    name: str
    price_monthly: int
    features: list[str]


class BillingPlansResponse(BaseModel):
    free: PlanFeatures
    pro: PlanFeatures
    stripe_publishable_key: str = ""


class CheckoutSessionResponse(BaseModel):
    checkout_url: str


class PortalSessionResponse(BaseModel):
    portal_url: str


class SubscriptionStatusResponse(BaseModel):
    plan: Plan
    status: SubscriptionStatus
    is_pro: bool
    current_period_end: datetime | None = None
    stripe_customer_id: str | None = None
