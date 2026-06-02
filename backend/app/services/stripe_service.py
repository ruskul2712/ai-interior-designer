from __future__ import annotations

from datetime import datetime, timezone

import stripe
import structlog
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import BadRequestError
from app.models.subscription import Plan, Subscription, SubscriptionStatus
from app.models.user import User

logger = structlog.get_logger()

STRIPE_STATUS_MAP: dict[str, SubscriptionStatus] = {
    "active": SubscriptionStatus.ACTIVE,
    "trialing": SubscriptionStatus.TRIALING,
    "past_due": SubscriptionStatus.PAST_DUE,
    "canceled": SubscriptionStatus.CANCELLED,
    "incomplete": SubscriptionStatus.INCOMPLETE,
    "incomplete_expired": SubscriptionStatus.INCOMPLETE,
    "unpaid": SubscriptionStatus.PAST_DUE,
}


class StripeService:
    def __init__(self, db: Session) -> None:
        self.db = db
        stripe.api_key = settings.STRIPE_SECRET_KEY

    def get_or_create_customer(self, user: User) -> str:
        sub = user.subscription
        if sub.stripe_customer_id:
            return sub.stripe_customer_id

        customer = stripe.Customer.create(
            email=user.email,
            name=user.name or "",
            metadata={"user_id": str(user.id)},
        )
        sub.stripe_customer_id = customer.id
        self.db.add(sub)
        self.db.commit()
        logger.info("Created Stripe customer", user_id=str(user.id), customer_id=customer.id)
        return customer.id

    def create_checkout_session(self, user: User) -> str:
        if not settings.STRIPE_SECRET_KEY:
            raise BadRequestError("Stripe is not configured")
        if not settings.STRIPE_PRO_PRICE_ID:
            raise BadRequestError("Pro price ID is not configured")
        if user.subscription.is_pro:
            raise BadRequestError("Already on Pro plan")

        customer_id = self.get_or_create_customer(user)

        session = stripe.checkout.Session.create(
            customer=customer_id,
            payment_method_types=["card"],
            line_items=[{"price": settings.STRIPE_PRO_PRICE_ID, "quantity": 1}],
            mode="subscription",
            success_url=f"{settings.FRONTEND_URL}/billing?success=true",
            cancel_url=f"{settings.FRONTEND_URL}/billing?cancelled=true",
            metadata={"user_id": str(user.id)},
            allow_promotion_codes=True,
        )

        if not session.url:
            raise BadRequestError("Failed to create checkout session")

        logger.info("Created checkout session", user_id=str(user.id))
        return session.url

    def create_portal_session(self, user: User) -> str:
        if not settings.STRIPE_SECRET_KEY:
            raise BadRequestError("Stripe is not configured")

        customer_id = user.subscription.stripe_customer_id
        if not customer_id:
            raise BadRequestError("No billing account found. Please upgrade first.")

        session = stripe.billing_portal.Session.create(
            customer=customer_id,
            return_url=f"{settings.FRONTEND_URL}/billing",
        )
        return session.url

    def handle_webhook(self, raw_body: bytes, sig_header: str) -> None:
        if not settings.STRIPE_WEBHOOK_SECRET:
            logger.warning("Webhook secret not set, skipping signature verification")
            import json
            event = stripe.Event.construct_from(json.loads(raw_body), stripe.api_key)
        else:
            try:
                event = stripe.Webhook.construct_event(
                    raw_body, sig_header, settings.STRIPE_WEBHOOK_SECRET
                )
            except stripe.error.SignatureVerificationError as e:
                raise BadRequestError(f"Invalid webhook signature: {e}")
            except ValueError as e:
                raise BadRequestError(f"Invalid webhook payload: {e}")

        event_type: str = event["type"]
        obj = event["data"]["object"]

        handlers = {
            "checkout.session.completed": self._on_checkout_completed,
            "customer.subscription.updated": self._on_subscription_updated,
            "customer.subscription.deleted": self._on_subscription_deleted,
        }
        handler = handlers.get(event_type)
        if handler:
            logger.info("Processing Stripe webhook", event_type=event_type)
            handler(obj)

    # ─── Private handlers ────────────────────────────────────────────────────

    def _on_checkout_completed(self, session_obj: dict) -> None:
        user_id: str | None = (session_obj.get("metadata") or {}).get("user_id")
        if not user_id:
            logger.warning("checkout.session.completed missing user_id metadata")
            return

        stripe_sub_id: str | None = session_obj.get("subscription")

        sub = self.db.query(Subscription).filter_by(user_id=user_id).first()
        if not sub:
            return

        sub.plan = Plan.PRO
        sub.status = SubscriptionStatus.ACTIVE
        if stripe_sub_id:
            sub.stripe_subscription_id = stripe_sub_id
            # Fetch period from Stripe subscription
            try:
                stripe_sub = stripe.Subscription.retrieve(stripe_sub_id)
                sub.current_period_start = datetime.fromtimestamp(
                    stripe_sub["current_period_start"], tz=timezone.utc
                )
                sub.current_period_end = datetime.fromtimestamp(
                    stripe_sub["current_period_end"], tz=timezone.utc
                )
            except Exception:
                pass

        self.db.add(sub)
        self.db.commit()
        logger.info("User upgraded to Pro", user_id=user_id)

    def _on_subscription_updated(self, stripe_sub: dict) -> None:
        sub = (
            self.db.query(Subscription)
            .filter_by(stripe_subscription_id=stripe_sub["id"])
            .first()
        )
        if not sub:
            return

        stripe_status: str = stripe_sub.get("status", "")
        new_status = STRIPE_STATUS_MAP.get(stripe_status, SubscriptionStatus.INCOMPLETE)
        sub.status = new_status

        # Downgrade if subscription ended
        if stripe_status in ("canceled", "incomplete_expired"):
            sub.plan = Plan.FREE

        period_end = stripe_sub.get("current_period_end")
        if period_end:
            sub.current_period_end = datetime.fromtimestamp(period_end, tz=timezone.utc)

        period_start = stripe_sub.get("current_period_start")
        if period_start:
            sub.current_period_start = datetime.fromtimestamp(period_start, tz=timezone.utc)

        self.db.add(sub)
        self.db.commit()
        logger.info("Subscription updated", stripe_sub_id=stripe_sub["id"], status=stripe_status)

    def _on_subscription_deleted(self, stripe_sub: dict) -> None:
        sub = (
            self.db.query(Subscription)
            .filter_by(stripe_subscription_id=stripe_sub["id"])
            .first()
        )
        if not sub:
            return

        sub.plan = Plan.FREE
        sub.status = SubscriptionStatus.CANCELLED
        self.db.add(sub)
        self.db.commit()
        logger.info("Subscription cancelled", stripe_sub_id=stripe_sub["id"])
