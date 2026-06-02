from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.generation import GenerationStatus
from app.models.project import Project, RoomType
from app.models.user import User


@pytest.fixture
def project(db: Session, test_user: User) -> Project:
    p = Project(user_id=test_user.id, name="Test Room", room_type=RoomType.LIVING_ROOM)
    db.add(p)
    db.commit()
    db.refresh(p)
    return p


class TestGenerationCreate:
    def test_create_generation(
        self, client: TestClient, auth_headers: dict, project: Project
    ) -> None:
        with patch("app.api.v1.endpoints.generations.generate_design") as mock_task:
            mock_task.apply_async.return_value = MagicMock(id="task-123")
            response = client.post(
                f"/api/v1/projects/{project.id}/generate",
                json={"style": "scandinavian", "budget": "medium"},
                headers=auth_headers,
            )

        assert response.status_code == 202
        data = response.json()
        assert data["status"] == "pending"
        assert data["style"] == "scandinavian"
        assert data["budget"] == "medium"

    def test_create_generation_free_limit(
        self, client: TestClient, auth_headers: dict, project: Project, db: Session, test_user: User
    ) -> None:
        # Exhaust free limit
        from app.models.usage import UsageLimit
        usage = db.query(UsageLimit).filter(UsageLimit.user_id == test_user.id).first()
        usage.generation_count = 3
        db.commit()

        with patch("app.api.v1.endpoints.generations.generate_design"):
            response = client.post(
                f"/api/v1/projects/{project.id}/generate",
                json={"style": "modern", "budget": "low"},
                headers=auth_headers,
            )

        assert response.status_code == 403
        assert "upgrade" in response.json()["detail"].lower()

    def test_get_generation(
        self, client: TestClient, auth_headers: dict, project: Project
    ) -> None:
        with patch("app.api.v1.endpoints.generations.generate_design") as mock_task:
            mock_task.apply_async.return_value = MagicMock(id="task-456")
            create = client.post(
                f"/api/v1/projects/{project.id}/generate",
                json={"style": "loft", "budget": "high"},
                headers=auth_headers,
            )

        gen_id = create.json()["id"]
        response = client.get(f"/api/v1/generations/{gen_id}", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["id"] == gen_id

    def test_list_project_generations(
        self, client: TestClient, auth_headers: dict, project: Project
    ) -> None:
        response = client.get(
            f"/api/v1/projects/{project.id}/generations", headers=auth_headers
        )
        assert response.status_code == 200
        assert "items" in response.json()


class TestGenerationTask:
    def test_task_marks_completed(self, db: Session, test_user: User) -> None:
        from app.models.generation import Generation
        from app.models.project import Project
        from app.services.generation_service import GenerationService

        project = Project(user_id=test_user.id, name="Task Test", room_type=RoomType.BEDROOM)
        db.add(project)
        db.flush()

        gen = Generation(
            project_id=project.id,
            user_id=test_user.id,
            style="modern",
            budget="medium",
            status=GenerationStatus.PENDING,
        )
        db.add(gen)
        db.commit()

        service = GenerationService(db)
        service.mark_processing(gen.id)

        db.refresh(gen)
        assert gen.status == GenerationStatus.PROCESSING

        service.mark_completed(
            gen.id,
            [("key/0.png", "http://s3/0.png"), ("key/1.png", "http://s3/1.png")],
        )
        db.refresh(gen)
        assert gen.status == GenerationStatus.COMPLETED
        assert len(gen.results) == 2
