from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.project import Project, RoomType
from app.models.user import User


@pytest.fixture
def test_project(db: Session, test_user: User) -> Project:
    project = Project(
        user_id=test_user.id,
        name="Test Living Room",
        room_type=RoomType.LIVING_ROOM,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


class TestChatEndpoints:
    def test_get_session_empty(
        self, client: TestClient, auth_headers: dict, test_project: Project
    ) -> None:
        resp = client.get(
            f"/api/v1/projects/{test_project.id}/chat",
            headers=auth_headers,
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["messages"] == []

    def test_send_message(
        self, client: TestClient, auth_headers: dict, test_project: Project
    ) -> None:
        with patch(
            "app.services.chat_service.AIService"
        ) as mock_ai_class:
            mock_ai = MagicMock()
            mock_ai.chat_with_consultant.return_value = (
                "Great choice! A modern living room would look wonderful.",
                150,
            )
            mock_ai_class.return_value = mock_ai

            resp = client.post(
                f"/api/v1/projects/{test_project.id}/chat",
                json={"content": "What style should I choose?"},
                headers=auth_headers,
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["user_message"]["role"] == "user"
        assert data["user_message"]["content"] == "What style should I choose?"
        assert data["assistant_message"]["role"] == "assistant"
        assert "modern" in data["assistant_message"]["content"].lower()

    def test_session_persists_messages(
        self, client: TestClient, auth_headers: dict, test_project: Project
    ) -> None:
        with patch("app.services.chat_service.AIService") as mock_ai_class:
            mock_ai = MagicMock()
            mock_ai.chat_with_consultant.return_value = ("I recommend Scandinavian style.", 100)
            mock_ai_class.return_value = mock_ai

            client.post(
                f"/api/v1/projects/{test_project.id}/chat",
                json={"content": "Hello!"},
                headers=auth_headers,
            )

        resp = client.get(
            f"/api/v1/projects/{test_project.id}/chat",
            headers=auth_headers,
        )
        assert resp.status_code == 200
        data = resp.json()
        assert len(data["messages"]) == 2
        assert data["messages"][0]["role"] == "user"
        assert data["messages"][1]["role"] == "assistant"

    def test_clear_session(
        self, client: TestClient, auth_headers: dict, test_project: Project
    ) -> None:
        with patch("app.services.chat_service.AIService") as mock_ai_class:
            mock_ai = MagicMock()
            mock_ai.chat_with_consultant.return_value = ("Sure!", 50)
            mock_ai_class.return_value = mock_ai

            client.post(
                f"/api/v1/projects/{test_project.id}/chat",
                json={"content": "Hi"},
                headers=auth_headers,
            )

        del_resp = client.delete(
            f"/api/v1/projects/{test_project.id}/chat",
            headers=auth_headers,
        )
        assert del_resp.status_code == 204

        resp = client.get(
            f"/api/v1/projects/{test_project.id}/chat",
            headers=auth_headers,
        )
        assert resp.json()["messages"] == []

    def test_cannot_access_other_user_project(
        self, client: TestClient, db: Session
    ) -> None:
        from app.core.security import create_access_token, hash_password
        from app.models.subscription import Plan, Subscription, SubscriptionStatus
        from app.models.usage import UsageLimit

        other = User(
            email="other2@example.com",
            password_hash=hash_password("pw"),
            is_active=True,
            is_verified=True,
        )
        db.add(other)
        db.flush()
        db.add(Subscription(user_id=other.id, plan=Plan.FREE, status=SubscriptionStatus.ACTIVE))
        db.add(UsageLimit(user_id=other.id, generation_count=0))

        project = Project(user_id=other.id, name="Other Project", room_type=RoomType.BEDROOM)
        db.add(project)
        db.commit()

        me = User(
            email="me2@example.com",
            password_hash=hash_password("pw"),
            is_active=True,
            is_verified=True,
        )
        db.add(me)
        db.flush()
        db.add(Subscription(user_id=me.id, plan=Plan.FREE, status=SubscriptionStatus.ACTIVE))
        db.add(UsageLimit(user_id=me.id, generation_count=0))
        db.commit()

        token = create_access_token(str(me.id))
        headers = {"Authorization": f"Bearer {token}"}

        resp = client.get(
            f"/api/v1/projects/{project.id}/chat",
            headers=headers,
        )
        assert resp.status_code == 404

    def test_content_validation(
        self, client: TestClient, auth_headers: dict, test_project: Project
    ) -> None:
        resp = client.post(
            f"/api/v1/projects/{test_project.id}/chat",
            json={"content": ""},
            headers=auth_headers,
        )
        assert resp.status_code == 422

        resp = client.post(
            f"/api/v1/projects/{test_project.id}/chat",
            json={"content": "x" * 2001},
            headers=auth_headers,
        )
        assert resp.status_code == 422
