"""Tests for system/custom Activities and ActivityLogs."""
from datetime import date

import pytest

from apps.activities.models import Activity, ActivityLog

from .factories import ActivityFactory, ActivityLogFactory, ObservationFactory


@pytest.mark.django_db
def test_system_default_activities_seeded_and_read_only(user_client):
    list_resp = user_client.get("/api/v1/activities/?is_system_default=true")
    assert list_resp.status_code == 200
    results = list_resp.json()["results"]
    assert len(results) >= 10
    system_id = results[0]["id"]

    assert user_client.patch(
        f"/api/v1/activities/{system_id}/", {"name": "Modified"}, format="json"
    ).status_code == 403
    assert user_client.delete(f"/api/v1/activities/{system_id}/").status_code == 403


@pytest.mark.django_db
def test_custom_activity_and_activity_log_isolation(user_client, other_client, user, other_user):
    # Create custom activity
    create_resp = user_client.post(
        "/api/v1/activities/",
        {
            "name": "Evening Tea Walk",
            "category": "movement",
            "default_duration_minutes": 15,
            "is_system_default": True,  # must be ignored
        },
        format="json",
    )
    assert create_resp.status_code == 201
    custom_id = create_resp.json()["id"]
    assert create_resp.json()["is_system_default"] is False

    # Other user cannot view or modify or log this custom activity
    assert other_client.get(f"/api/v1/activities/{custom_id}/").status_code == 404
    bad_log_other_act = other_client.post(
        "/api/v1/activities/logs/",
        {
            "activity": custom_id,
            "performed_date": date.today().isoformat(),
            "duration_minutes": 20,
        },
        format="json",
    )
    assert bad_log_other_act.status_code == 400

    # User logs activity linked to own observation
    own_obs = ObservationFactory(user=user)
    other_obs = ObservationFactory(user=other_user)

    bad_obs_link = user_client.post(
        "/api/v1/activities/logs/",
        {
            "activity": custom_id,
            "observation": str(other_obs.id),
            "performed_date": date.today().isoformat(),
            "duration_minutes": 20,
        },
        format="json",
    )
    assert bad_obs_link.status_code == 400

    log_resp = user_client.post(
        "/api/v1/activities/logs/",
        {
            "activity": custom_id,
            "observation": str(own_obs.id),
            "performed_date": date.today().isoformat(),
            "duration_minutes": 25,
            "intensity": "moderate",
            "notes": "Relaxing pace",
        },
        format="json",
    )
    assert log_resp.status_code == 201
    log_id = log_resp.json()["id"]
    assert log_resp.json()["activity_name"] == "Evening Tea Walk"

    # Log route resolves cleanly and isolates by user
    list_logs = user_client.get(f"/api/v1/activities/logs/?observation={own_obs.id}")
    assert list_logs.status_code == 200
    assert [row["id"] for row in list_logs.json()["results"]] == [log_id]

    assert other_client.get(f"/api/v1/activities/logs/{log_id}/").status_code == 404
    assert other_client.delete(f"/api/v1/activities/logs/{log_id}/").status_code == 404
    assert ActivityLog.objects.filter(id=log_id).exists()

    # Invalid UUID query filter yields 400, not 500
    assert user_client.get("/api/v1/activities/logs/?activity=not-a-uuid").status_code == 400

    # System activity can be logged by any user
    sys_act = Activity.objects.filter(is_system_default=True).first()
    sys_log = user_client.post(
        "/api/v1/activities/logs/",
        {
            "activity": str(sys_act.id),
            "performed_date": date.today().isoformat(),
            "duration_minutes": 10,
            "intensity": "low",
        },
        format="json",
    )
    assert sys_log.status_code == 201
    ActivityFactory(user=other_user)
    ActivityLogFactory(user=other_user)
