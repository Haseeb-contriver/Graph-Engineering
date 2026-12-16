"""Tests for registration, JWT login/refresh/logout, /me/, and account deletion."""
import pytest
from django.contrib.auth import get_user_model

from apps.observations.models import Observation
from apps.profiles.models import WellnessProfile

from .factories import ObservationFactory, UserFactory

User = get_user_model()


@pytest.mark.django_db
def test_register_creates_user_profile_and_tokens(api_client):
    payload = {
        "email": "NewUser@Example.COM",
        "password": "StrongPassword123!",
        "password_confirm": "StrongPassword123!",
        "full_name": "New User",
    }
    response = api_client.post("/api/v1/auth/register/", payload, format="json")
    assert response.status_code == 201
    data = response.json()
    assert data["user"]["email"] == "newuser@example.com"
    assert data["user"]["full_name"] == "New User"
    assert "access" in data
    assert "refresh" in data

    created_user = User.objects.get(email="newuser@example.com")
    profile = WellnessProfile.objects.get(user=created_user)
    assert profile.display_name == "New User"
    assert profile.onboarding_completed is False


@pytest.mark.django_db
def test_register_validation_errors(api_client):
    UserFactory(email="taken@example.com")

    dup_resp = api_client.post(
        "/api/v1/auth/register/",
        {"email": "TAKEN@example.com", "password": "StrongPassword123!"},
        format="json",
    )
    assert dup_resp.status_code == 400

    mismatch_resp = api_client.post(
        "/api/v1/auth/register/",
        {
            "email": "other@example.com",
            "password": "StrongPassword123!",
            "password_confirm": "Different123!",
        },
        format="json",
    )
    assert mismatch_resp.status_code == 400

    weak_resp = api_client.post(
        "/api/v1/auth/register/",
        {"email": "weak@example.com", "password": "123"},
        format="json",
    )
    assert weak_resp.status_code == 400


@pytest.mark.django_db
def test_jwt_login_refresh_rotation_and_logout_blacklist(api_client):
    UserFactory(email="jwtuser@example.com", password="StrongPassword123!")

    bad_login = api_client.post(
        "/api/v1/auth/login/",
        {"email": "jwtuser@example.com", "password": "WrongPassword!"},
        format="json",
    )
    assert bad_login.status_code == 401

    login_resp = api_client.post(
        "/api/v1/auth/login/",
        {"email": "JWTUSER@example.com", "password": "StrongPassword123!"},
        format="json",
    )
    assert login_resp.status_code == 200
    tokens = login_resp.json()
    assert tokens["user"]["email"] == "jwtuser@example.com"

    # Access protected endpoint using Bearer token
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    me_resp = api_client.get("/api/v1/auth/me/")
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == "jwtuser@example.com"

    # Refresh rotates token and blacklists old refresh token
    refresh_resp = api_client.post(
        "/api/v1/auth/refresh/",
        {"refresh": tokens["refresh"]},
        format="json",
    )
    assert refresh_resp.status_code == 200
    new_tokens = refresh_resp.json()
    assert new_tokens["access"]
    assert new_tokens["refresh"] != tokens["refresh"]

    reuse_old = api_client.post(
        "/api/v1/auth/refresh/",
        {"refresh": tokens["refresh"]},
        format="json",
    )
    assert reuse_old.status_code == 401

    # Logout blacklists the current refresh token
    logout_resp = api_client.post(
        "/api/v1/auth/logout/",
        {"refresh": new_tokens["refresh"]},
        format="json",
    )
    assert logout_resp.status_code == 200

    after_logout = api_client.post(
        "/api/v1/auth/refresh/",
        {"refresh": new_tokens["refresh"]},
        format="json",
    )
    assert after_logout.status_code == 401


@pytest.mark.django_db
def test_cannot_blacklist_other_users_refresh_token(api_client, user, other_user):
    login_other = api_client.post(
        "/api/v1/auth/login/",
        {"email": other_user.email, "password": "StrongPass123!"},
        format="json",
    )
    other_refresh = login_other.json()["refresh"]

    api_client.force_authenticate(user=user)
    resp = api_client.post("/api/v1/auth/logout/", {"refresh": other_refresh}, format="json")
    assert resp.status_code == 400


@pytest.mark.django_db
def test_current_user_update_and_account_deletion(api_client):
    account = UserFactory(email="delete_me@example.com", password="StrongPassword123!")
    ObservationFactory(user=account)

    login_resp = api_client.post(
        "/api/v1/auth/login/",
        {"email": account.email, "password": "StrongPassword123!"},
        format="json",
    )
    tokens = login_resp.json()
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")

    patch_resp = api_client.patch(
        "/api/v1/auth/me/",
        {"full_name": "Updated Name"},
        format="json",
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["full_name"] == "Updated Name"

    delete_resp = api_client.delete("/api/v1/auth/account/")
    assert delete_resp.status_code == 204
    assert not User.objects.filter(id=account.id).exists()
    assert not Observation.objects.filter(user_id=account.id).exists()

    refresh_after_delete = api_client.post(
        "/api/v1/auth/refresh/",
        {"refresh": tokens["refresh"]},
        format="json",
    )
    assert refresh_after_delete.status_code == 401
