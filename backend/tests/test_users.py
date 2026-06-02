from __future__ import annotations

from fastapi.testclient import TestClient

from app.models.user import User


class TestGetMe:
    def test_get_me_authenticated(self, client: TestClient, test_user: User, auth_headers: dict) -> None:
        response = client.get("/api/v1/users/me", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == test_user.email
        assert data["name"] == test_user.name
        assert "password_hash" not in data

    def test_get_me_unauthenticated(self, client: TestClient) -> None:
        response = client.get("/api/v1/users/me")
        assert response.status_code == 401

    def test_get_me_invalid_token(self, client: TestClient) -> None:
        response = client.get(
            "/api/v1/users/me",
            headers={"Authorization": "Bearer invalid.token"},
        )
        assert response.status_code == 401


class TestUpdateMe:
    def test_update_name(self, client: TestClient, auth_headers: dict) -> None:
        response = client.put(
            "/api/v1/users/me",
            json={"name": "Updated Name"},
            headers=auth_headers,
        )
        assert response.status_code == 200
        assert response.json()["name"] == "Updated Name"

    def test_update_unauthenticated(self, client: TestClient) -> None:
        response = client.put("/api/v1/users/me", json={"name": "Test"})
        assert response.status_code == 401


class TestDeleteMe:
    def test_delete_deactivates_account(
        self, client: TestClient, auth_headers: dict
    ) -> None:
        response = client.delete("/api/v1/users/me", headers=auth_headers)
        assert response.status_code == 200

        # After deactivation, me endpoint should fail
        response2 = client.get("/api/v1/users/me", headers=auth_headers)
        assert response2.status_code == 403
