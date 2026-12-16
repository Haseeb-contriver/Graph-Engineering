"""Tests for wellness profiles, daily routines, stressors, and onboarding tracking."""
import pytest

from apps.profiles.models import DailyRoutine, UserStressor, WellnessProfile

from .factories import UserStressorFactory


@pytest.mark.django_db
def test_profile_get_and_update_validation(user_client, user):
    get_resp = user_client.get("/api/v1/profile/")
    assert get_resp.status_code == 200
    assert get_resp.json()["onboarding_completed"] is False

    bad_tz = user_client.patch(
        "/api/v1/profile/",
        {"timezone": "Mars/Olympus"},
        format="json",
    )
    assert bad_tz.status_code == 400

    bad_prefs = user_client.patch(
        "/api/v1/profile/",
        {"support_preferences": ["not-a-dict"]},
        format="json",
    )
    assert bad_prefs.status_code == 400

    patch_resp = user_client.patch(
        "/api/v1/profile/",
        {
            "display_name": "Alice W.",
            "timezone": "America/New_York",
            "wellness_focus": "Sleep & Calm",
            "support_preferences": {"gentle_reminders": True},
            "onboarding_completed": True,  # read-only on profile endpoint
        },
        format="json",
    )
    assert patch_resp.status_code == 200
    data = patch_resp.json()
    assert data["display_name"] == "Alice W."
    assert data["timezone"] == "America/New_York"
    assert data["onboarding_completed"] is False


@pytest.mark.django_db
def test_daily_routine_crud_and_validation(user_client, user):
    bad_hours = user_client.patch(
        "/api/v1/profile/routine/",
        {"target_sleep_hours": "25.00"},
        format="json",
    )
    assert bad_hours.status_code == 400

    ok_resp = user_client.put(
        "/api/v1/profile/routine/",
        {
            "wake_time": "07:00:00",
            "sleep_time": "23:00:00",
            "target_sleep_hours": "8.00",
            "work_schedule": "09:00-17:00",
            "morning_routine": "Water and stretch",
        },
        format="json",
    )
    assert ok_resp.status_code == 200
    assert ok_resp.json()["target_sleep_hours"] == "8.00"
    assert DailyRoutine.objects.filter(user=user).count() == 1


@pytest.mark.django_db
def test_stressors_crud_validation_and_isolation(user_client, other_client, user, other_user):
    other_stressor = UserStressorFactory(user=other_user, name="Private Stressor")

    create_resp = user_client.post(
        "/api/v1/profile/stressors/",
        {"name": "Deadlines", "category": "work", "severity": 4},
        format="json",
    )
    assert create_resp.status_code == 201
    stressor_id = create_resp.json()["id"]

    # Case-insensitive duplicate blocked
    dup_resp = user_client.post(
        "/api/v1/profile/stressors/",
        {"name": "deadlines", "category": "work", "severity": 3},
        format="json",
    )
    assert dup_resp.status_code == 400

    # Severity bounds enforced
    bad_sev = user_client.post(
        "/api/v1/profile/stressors/",
        {"name": "Noise", "category": "environment", "severity": 6},
        format="json",
    )
    assert bad_sev.status_code == 400

    # Cross-user isolation
    assert other_client.get(f"/api/v1/profile/stressors/{stressor_id}/").status_code == 404
    assert user_client.get(f"/api/v1/profile/stressors/{other_stressor.id}/").status_code == 404
    assert other_client.delete(f"/api/v1/profile/stressors/{stressor_id}/").status_code == 404
    assert UserStressor.objects.filter(id=stressor_id).exists()


@pytest.mark.django_db
def test_onboarding_flow_and_completion_tracking(user_client, user):
    # Save draft without completing
    draft_resp = user_client.post(
        "/api/v1/onboarding/",
        {
            "display_name": "Alice Draft",
            "timezone": "UTC",
            "complete": False,
        },
        format="json",
    )
    assert draft_resp.status_code == 200
    assert draft_resp.json()["onboarding_completed"] is False
    assert draft_resp.json()["onboarding_completed_at"] is None

    # Duplicate stressor names in payload rejected atomically
    dup_payload = user_client.post(
        "/api/v1/onboarding/",
        {
            "stressors": [
                {"name": "Work", "category": "work", "severity": 4},
                {"name": "work", "category": "work", "severity": 2},
            ]
        },
        format="json",
    )
    assert dup_payload.status_code == 400

    # Complete onboarding atomically
    complete_resp = user_client.post(
        "/api/v1/onboarding/",
        {
            "display_name": "Alice Ready",
            "timezone": "Asia/Karachi",
            "wellness_focus": "Consistent sleep and stress balance",
            "preferred_check_in_time": "20:30:00",
            "daily_routine": {
                "wake_time": "06:30:00",
                "sleep_time": "22:30:00",
                "target_sleep_hours": "8.00",
                "work_schedule": "09:00-17:30",
            },
            "stressors": [
                {"name": "Sprint Deadlines", "category": "work", "severity": 4},
                {"name": "Late Screen Time", "category": "sleep", "severity": 3},
            ],
            "complete": True,
        },
        format="json",
    )
    assert complete_resp.status_code == 200
    data = complete_resp.json()
    assert data["onboarding_completed"] is True
    assert data["onboarding_completed_at"] is not None
    assert data["profile"]["display_name"] == "Alice Ready"
    assert data["profile"]["daily_routine"]["target_sleep_hours"] == "8.00"
    assert len(data["profile"]["stressors"]) == 2

    profile = WellnessProfile.objects.get(user=user)
    assert profile.onboarding_completed is True

    get_state = user_client.get("/api/v1/onboarding/")
    assert get_state.status_code == 200
    assert get_state.json()["onboarding_completed"] is True
