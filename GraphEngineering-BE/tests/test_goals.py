"""Tests for personal wellness Goals, status transitions, filtering, and progress logs."""
from datetime import date, timedelta
from decimal import Decimal

import pytest

from apps.goals.models import Goal, GoalStatus

from .factories import GoalFactory


@pytest.mark.django_db
def test_goal_lifecycle_transitions_and_filtering(user_client, other_client, user, other_user):
    other_goal = GoalFactory(user=other_user, title="Other Goal")

    # Reject target_date earlier than start_date
    bad_dates = user_client.post(
        "/api/v1/goals/",
        {
            "title": "Bad dates goal",
            "start_date": date.today().isoformat(),
            "target_date": (date.today() - timedelta(days=2)).isoformat(),
        },
        format="json",
    )
    assert bad_dates.status_code == 400

    create_resp = user_client.post(
        "/api/v1/goals/",
        {
            "title": "Daily 10-min breathing",
            "description": "Unwind before sleep",
            "category": "mindfulness",
            "target_value": "70.00",
            "unit": "minutes",
        },
        format="json",
    )
    assert create_resp.status_code == 201
    goal_id = create_resp.json()["id"]
    assert create_resp.json()["status"] == GoalStatus.ACTIVE

    # Filter by status and search
    user_client.post(
        "/api/v1/goals/",
        {"title": "Sleep by 11pm", "category": "sleep"},
        format="json",
    )
    filtered = user_client.get("/api/v1/goals/?category=mindfulness&search=breathing")
    assert filtered.status_code == 200
    assert [g["id"] for g in filtered.json()["results"]] == [goal_id]

    # Valid status transitions: active -> paused -> completed -> active -> archived
    assert user_client.post(
        f"/api/v1/goals/{goal_id}/transition/", {"status": "paused"}, format="json"
    ).status_code == 200

    comp = user_client.post(
        f"/api/v1/goals/{goal_id}/transition/", {"status": "completed"}, format="json"
    )
    assert comp.status_code == 200
    assert comp.json()["completed_at"] is not None

    # Invalid transition: completed -> paused
    assert user_client.post(
        f"/api/v1/goals/{goal_id}/transition/", {"status": "paused"}, format="json"
    ).status_code == 400
    assert user_client.patch(
        f"/api/v1/goals/{goal_id}/", {"status": "paused"}, format="json"
    ).status_code == 400

    # Reopen completed -> active clears completed_at
    reopen = user_client.post(
        f"/api/v1/goals/{goal_id}/transition/", {"status": "active"}, format="json"
    )
    assert reopen.status_code == 200
    assert reopen.json()["completed_at"] is None

    # Archive goal, then verify archived -> completed is rejected
    assert user_client.post(
        f"/api/v1/goals/{goal_id}/transition/", {"status": "archived"}, format="json"
    ).status_code == 200
    assert user_client.post(
        f"/api/v1/goals/{goal_id}/transition/", {"status": "completed"}, format="json"
    ).status_code == 400

    # Cross-user isolation
    assert other_client.get(f"/api/v1/goals/{goal_id}/").status_code == 404
    assert user_client.get(f"/api/v1/goals/{other_goal.id}/").status_code == 404


@pytest.mark.django_db
def test_goal_progress_logs_update_and_revert_current_value(user_client, other_client, user):
    goal = GoalFactory(user=user, target_value=Decimal("50.00"), current_value=Decimal("0.00"))

    # Invalid <= 0 progress rejected
    assert user_client.post(
        f"/api/v1/goals/{goal.id}/progress/",
        {"value": "0.00"},
        format="json",
    ).status_code == 400

    p1 = user_client.post(
        f"/api/v1/goals/{goal.id}/progress/",
        {"value": "15.00", "notes": "Session 1"},
        format="json",
    )
    assert p1.status_code == 201
    log_id = p1.json()["id"]

    p2 = user_client.post(
        f"/api/v1/goals/{goal.id}/progress/",
        {"value": "10.50"},
        format="json",
    )
    assert p2.status_code == 201

    goal.refresh_from_db()
    assert goal.current_value == Decimal("25.50")

    # Cross-user cannot read or log progress
    assert other_client.get(f"/api/v1/goals/{goal.id}/progress/").status_code == 404
    assert other_client.post(
        f"/api/v1/goals/{goal.id}/progress/", {"value": "5.00"}, format="json"
    ).status_code == 404

    # Deleting log reverts current_value
    del_resp = user_client.delete(f"/api/v1/goals/{goal.id}/progress/{log_id}/")
    assert del_resp.status_code == 204
    goal.refresh_from_db()
    assert goal.current_value == Decimal("10.50")

    # Archived goal rejects new progress logs
    user_client.post(f"/api/v1/goals/{goal.id}/transition/", {"status": "archived"}, format="json")
    assert user_client.post(
        f"/api/v1/goals/{goal.id}/progress/", {"value": "5.00"}, format="json"
    ).status_code == 400
    assert Goal.objects.filter(id=goal.id).exists()
