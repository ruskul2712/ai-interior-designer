from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.core.config import settings
from app.core.exceptions import BadRequestError
from app.db.session import get_db
from app.models.user import User
from app.schemas.billing import (
    BillingPlansResponse,
    CheckoutSessionResponse,
    PlanFeatures,
    PortalSessionResponse,
    SubscriptionStatusResponse,
)
from app.services.stripe_service import StripeService

router = APIRouter(prefix="/billing", tags=["billing"])

_FREE_FEATURES = [
    "3 AI generations total",
    "All 9 design styles",
    "AI design consultant",
    "Project storage",
    "Image gallery",
]

_PRO_FEATURES = [
    "Unlimited AI generations",
    "Priority processing",
    "All Free features",
    "HD image downloads",
    "Advanced consultant context",
]


@router.get("/plans", response_model=BillingPlansResponse)
def get_plans() -> BillingPlansResponse:
    return BillingPlansResponse(
        free=PlanFeatures(name="Free", price_monthly=0, features=_FREE_FEATURES),
        pro=PlanFeatures(name="Pro", price_monthly=19, features=_PRO_FEATURES),
    )


@router.get("/status", response_model=SubscriptionStatusResponse)
def get_billing_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> SubscriptionStatusResponse:
    sub = current_user.subscription
    if not sub:
        raise BadRequestError("No subscription found")
    return SubscriptionStatusResponse.model_validate(sub)


@router.post("/checkout", response_model=CheckoutSessionResponse, status_code=201)
def create_checkout_session(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> CheckoutSessionResponse:
    url = StripeService(db).create_checkout_session(current_user)
    return CheckoutSessionResponse(checkout_url=url)


@router.post("/portal", response_model=PortalSessionResponse)
def create_portal_session(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> PortalSessionResponse:
    url = StripeService(db).create_portal_session(current_user)
    return PortalSessionResponse(portal_url=url)


@router.post("/webhook", include_in_schema=False)
async def stripe_webhook(
    request: Request,
    db: Session = Depends(get_db),
) -> dict:
    raw_body = await request.body()
    sig_header = request.headers.get("stripe-signature", "")
    StripeService(db).handle_webhook(raw_body, sig_header)
    return {"ok": True}
