from __future__ import annotations

import json
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.subscription import Plan, Subscription, SubscriptionStatus
from app.models.user import User


class TestBillingStatus:
    def test_get_status(self, client: TestClient, auth_headers: dict) -> None:
        resp = client.get("/api/v1/billing/status", headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["plan"] == "free"
        assert data["is_pro"] is False

    def test_requires_auth(self, client: TestClient) -> None:
        resp = client.get("/api/v1/billing/status")
        assert resp.status_code == 401


class TestGetPlans:
    def test_plans_returned(self, client: TestClient, auth_headers: dict) -> None:
        resp = client.get("/api/v1/billing/plans", headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["free"]["price_monthly"] == 0
        assert data["pro"]["price_monthly"] == 19
        assert len(data["free"]["features"]) > 0
        assert len(data["pro"]["features"]) > 0


class TestCheckout:
    def test_checkout_creates_session(
        self, client: TestClient, auth_headers: dict
    ) -> None:
        mock_session = MagicMock()
        mock_session.url = "https://checkout.stripe.com/test_session"

        mock_customer = MagicMock()
        mock_customer.id = "cus_test123"

        with patch("app.services.stripe_service.stripe") as mock_stripe:
            mock_stripe.Customer.create.return_value = mock_customer
            mock_stripe.checkout.Session.create.return_value = mock_session

            resp = client.post("/api/v1/billing/checkout", headers=auth_headers)

        assert resp.status_code == 201
        data = resp.json()
        assert data["checkout_url"] == "https://checkout.stripe.com/test_session"

    def test_checkout_fails_if_already_pro(
        self, client: TestClient, db: Session, test_user: User
    ) -> None:
        from app.core.security import create_access_token

        sub = db.query(Subscription).filter_by(user_id=test_user.id).first()
        sub.plan = Plan.PRO
        sub.status = SubscriptionStatus.ACTIVE
        db.add(sub)
        db.commit()

        token = create_access_token(str(test_user.id))
        headers = {"Authorization": f"Bearer {token}"}

        resp = client.post("/api/v1/billing/checkout", headers=headers)
        assert resp.status_code == 400
        assert "Already on Pro" in resp.json()["detail"]


class TestPortal:
    def test_portal_requires_customer_id(
        self, client: TestClient, auth_headers: dict
    ) -> None:
        resp = client.post("/api/v1/billing/portal", headers=auth_headers)
        assert resp.status_code == 400

    def test_portal_creates_session(
        self, client: TestClient, db: Session, test_user: User
    ) -> None:
        from app.core.security import create_access_token

        sub = db.query(Subscription).filter_by(user_id=test_user.id).first()
        sub.stripe_customer_id = "cus_existing123"
        db.add(sub)
        db.commit()

        mock_portal = MagicMock()
        mock_portal.url = "https://billing.stripe.com/portal/test"

        with patch("app.services.stripe_service.stripe") as mock_stripe:
            mock_stripe.billing_portal.Session.create.return_value = mock_portal
            token = create_access_token(str(test_user.id))
            resp = client.post(
                "/api/v1/billing/portal",
                headers={"Authorization": f"Bearer {token}"},
            )

        assert resp.status_code == 200
        assert resp.json()["portal_url"] == "https://billing.stripe.com/portal/test"


class TestWebhook:
    def _make_event(self, event_type: str, obj: dict) -> bytes:
        return json.dumps(
            {"type": event_type, "data": {"object": obj}}
        ).encode()

    def test_checkout_completed_upgrades_user(
        self, client: TestClient, db: Session, test_user: User
    ) -> None:
        payload = self._make_event(
            "checkout.session.completed",
            {
                "metadata": {"user_id": str(test_user.id)},
                "subscription": "sub_test123",
            },
        )

        with patch("app.services.stripe_service.stripe") as mock_stripe:
            mock_stripe.Webhook.construct_event.return_value = json.loads(payload)
            # Disable webhook secret check
            with patch("app.core.config.settings") as mock_settings:
                mock_settings.STRIPE_WEBHOOK_SECRET = ""
                mock_settings.STRIPE_SECRET_KEY = "sk_test"
                mock_stripe.Event.construct_from.return_value = json.loads(payload)

                resp = client.post(
                    "/api/v1/billing/webhook",
                    content=payload,
                    headers={"content-type": "application/json"},
                )

        # Verify subscription upgraded
        db.expire_all()
        sub = db.query(Subscription).filter_by(user_id=test_user.id).first()
        assert sub.plan == Plan.PRO

    def test_subscription_deleted_downgrades(
        self, client: TestClient, db: Session, test_user: User
    ) -> None:
        sub = db.query(Subscription).filter_by(user_id=test_user.id).first()
        sub.plan = Plan.PRO
        sub.status = SubscriptionStatus.ACTIVE
        sub.stripe_subscription_id = "sub_delete_test"
        db.add(sub)
        db.commit()

        payload = self._make_event(
            "customer.subscription.deleted",
            {"id": "sub_delete_test"},
        )

        with patch("app.services.stripe_service.stripe") as mock_stripe:
            mock_stripe.Event.construct_from.return_value = json.loads(payload)
            with patch("app.core.config.settings") as mock_settings:
                mock_settings.STRIPE_WEBHOOK_SECRET = ""
                mock_settings.STRIPE_SECRET_KEY = "sk_test"

                resp = client.post(
                    "/api/v1/billing/webhook",
                    content=payload,
                    headers={"content-type": "application/json"},
                )

        db.expire_all()
        sub = db.query(Subscription).filter_by(user_id=test_user.id).first()
        assert sub.plan == Plan.FREE
        assert sub.status == SubscriptionStatus.CANCELLED
