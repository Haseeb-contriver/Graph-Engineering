"""Tests for health check, OpenAPI schema/docs, and default unauthenticated rejection."""
import pytest


@pytest.mark.django_db
def test_health_check_connected(api_client):
    response = api_client.get("/api/v1/health/")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}


@pytest.mark.django_db
def test_openapi_schema_and_swagger_docs(api_client):
    schema_resp = api_client.get("/api/schema/")
    assert schema_resp.status_code == 200
    content = schema_resp.content.decode("utf-8")
    assert "/api/v1/auth/login/" in content
    assert "/api/v1/observations/" in content
    assert "/api/v1/care-circle/" in content

    docs_resp = api_client.get("/api/docs/")
    assert docs_resp.status_code == 200
    assert "swagger" in docs_resp.content.decode("utf-8").lower()


@pytest.mark.django_db
@pytest.mark.parametrize(
    "url",
    [
        "/api/v1/auth/me/",
        "/api/v1/profile/",
        "/api/v1/profile/routine/",
        "/api/v1/profile/stressors/",
        "/api/v1/onboarding/",
        "/api/v1/observations/",
        "/api/v1/activities/",
        "/api/v1/activities/logs/",
        "/api/v1/goals/",
        "/api/v1/care-circle/",
        "/api/v1/notifications/",
    ],
)
def test_protected_endpoints_require_authentication(api_client, url):
    response = api_client.get(url)
    assert response.status_code == 401
