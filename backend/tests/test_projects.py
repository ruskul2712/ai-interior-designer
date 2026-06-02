from __future__ import annotations

import io
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.project import RoomType
from app.models.user import User


class TestProjectCRUD:
    def test_create_project(self, client: TestClient, auth_headers: dict) -> None:
        response = client.post(
            "/api/v1/projects",
            json={"name": "My Living Room", "room_type": "living_room"},
            headers=auth_headers,
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "My Living Room"
        assert data["room_type"] == "living_room"
        assert data["image_count"] == 0

    def test_list_projects(self, client: TestClient, auth_headers: dict) -> None:
        # Create two projects
        for i in range(2):
            client.post(
                "/api/v1/projects",
                json={"name": f"Project {i}", "room_type": "bedroom"},
                headers=auth_headers,
            )
        response = client.get("/api/v1/projects", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert data["total"] >= 2

    def test_get_project(self, client: TestClient, auth_headers: dict) -> None:
        create = client.post(
            "/api/v1/projects",
            json={"name": "Test Project", "room_type": "kitchen"},
            headers=auth_headers,
        )
        project_id = create.json()["id"]

        response = client.get(f"/api/v1/projects/{project_id}", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["id"] == project_id

    def test_update_project(self, client: TestClient, auth_headers: dict) -> None:
        create = client.post(
            "/api/v1/projects",
            json={"name": "Old Name", "room_type": "office"},
            headers=auth_headers,
        )
        project_id = create.json()["id"]

        response = client.put(
            f"/api/v1/projects/{project_id}",
            json={"name": "New Name", "description": "Updated"},
            headers=auth_headers,
        )
        assert response.status_code == 200
        assert response.json()["name"] == "New Name"
        assert response.json()["description"] == "Updated"

    def test_delete_project(self, client: TestClient, auth_headers: dict) -> None:
        create = client.post(
            "/api/v1/projects",
            json={"name": "To Delete", "room_type": "other"},
            headers=auth_headers,
        )
        project_id = create.json()["id"]

        with patch("app.services.project_service.StorageService") as mock_storage:
            mock_storage.return_value.delete = MagicMock()
            response = client.delete(
                f"/api/v1/projects/{project_id}", headers=auth_headers
            )
        assert response.status_code == 200

        get_response = client.get(
            f"/api/v1/projects/{project_id}", headers=auth_headers
        )
        assert get_response.status_code == 404

    def test_cannot_access_other_users_project(
        self, client: TestClient, auth_headers: dict, db: Session
    ) -> None:
        from app.core.security import create_access_token, hash_password
        from app.models.subscription import Plan, Subscription, SubscriptionStatus
        from app.models.usage import UsageLimit

        other = User(
            email="other2@example.com",
            password_hash=hash_password("password123"),
            is_active=True,
        )
        db.add(other)
        db.flush()
        db.add(Subscription(user_id=other.id, plan=Plan.FREE, status=SubscriptionStatus.ACTIVE))
        db.add(UsageLimit(user_id=other.id))
        db.commit()

        create = client.post(
            "/api/v1/projects",
            json={"name": "My Project", "room_type": "other"},
            headers=auth_headers,
        )
        project_id = create.json()["id"]

        other_token = create_access_token(str(other.id))
        other_headers = {"Authorization": f"Bearer {other_token}"}

        response = client.get(
            f"/api/v1/projects/{project_id}", headers=other_headers
        )
        assert response.status_code == 403


class TestImageUpload:
    def _make_jpeg(self) -> bytes:
        img = io.BytesIO()
        from PIL import Image as PILImage
        PILImage.new("RGB", (100, 100), color=(255, 0, 0)).save(img, format="JPEG")
        return img.getvalue()

    def test_upload_image(self, client: TestClient, auth_headers: dict) -> None:
        create = client.post(
            "/api/v1/projects",
            json={"name": "Image Test", "room_type": "bedroom"},
            headers=auth_headers,
        )
        project_id = create.json()["id"]

        with patch("app.services.project_service.StorageService") as mock_cls:
            mock_instance = MagicMock()
            mock_instance.upload_image.return_value = (
                "projects/test/image.jpg",
                "http://localhost:9000/ai-interior/projects/test/image.jpg",
                100,
                100,
            )
            mock_cls.return_value = mock_instance

            response = client.post(
                f"/api/v1/projects/{project_id}/images",
                files={"file": ("room.jpg", self._make_jpeg(), "image/jpeg")},
                headers=auth_headers,
            )

        assert response.status_code == 201
        data = response.json()
        assert data["width"] == 100
        assert data["height"] == 100

    def test_upload_invalid_type(self, client: TestClient, auth_headers: dict) -> None:
        create = client.post(
            "/api/v1/projects",
            json={"name": "Image Test 2", "room_type": "other"},
            headers=auth_headers,
        )
        project_id = create.json()["id"]

        response = client.post(
            f"/api/v1/projects/{project_id}/images",
            files={"file": ("doc.pdf", b"fake pdf content", "application/pdf")},
            headers=auth_headers,
        )
        assert response.status_code == 400
