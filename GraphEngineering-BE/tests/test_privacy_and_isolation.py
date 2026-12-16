"""Tests for zero-trust user_id ignoring and privacy-safe logging."""
import logging
from datetime import date

import pytest

from apps.activities.models import Activity, ActivityLog
from apps.care_circle.models import CareCircleMembership
from apps.core.logging import PrivacySafeFilter
from apps.goals.models import Goal
from apps.observations.models import Observation
from apps.profiles.models import UserStressor


@pytest.mark.django_db
def test_client_supplied_user_id_is_never_trusted(user_client, user, other_user):
    spoofed = str(other_user.id)

    stressor_resp = user_client.post(
        "/api/v1/profile/stressors/",
        {"user": spoofed, "user_id": spoofed, "name": "Workload", "severity": 4},
        format="json",
    )
    assert stressor_resp.status_code == 201
    assert UserStressor.objects.get(id=stressor_resp.json()["id"]).user_id == user.id

    obs_resp = user_client.post(
        "/api/v1/observations/",
        {
            "user": spoofed,
            "user_id": spoofed,
            "observed_date": date.today().isoformat(),
            "journal_text": "Owned by caller only",
            "mood_record": {"rating": 7},
        },
        format="json",
    )
    assert obs_resp.status_code == 201
    obs = Observation.objects.get(id=obs_resp.json()["id"])
    assert obs.user_id == user.id
    assert obs.mood_record.user_id == user.id

    act_resp = user_client.post(
        "/api/v1/activities/",
        {"user": spoofed, "user_id": spoofed, "name": "Solo Stretch", "category": "movement"},
        format="json",
    )
    assert act_resp.status_code == 201
    act = Activity.objects.get(id=act_resp.json()["id"])
    assert act.user_id == user.id

    log_resp = user_client.post(
        "/api/v1/activities/logs/",
        {
            "user": spoofed,
            "user_id": spoofed,
            "activity": str(act.id),
            "performed_date": date.today().isoformat(),
            "duration_minutes": 15,
        },
        format="json",
    )
    assert log_resp.status_code == 201
    assert ActivityLog.objects.get(id=log_resp.json()["id"]).user_id == user.id

    goal_resp = user_client.post(
        "/api/v1/goals/",
        {"user": spoofed, "user_id": spoofed, "title": "Stay hydrated"},
        format="json",
    )
    assert goal_resp.status_code == 201
    assert Goal.objects.get(id=goal_resp.json()["id"]).user_id == user.id

    invite_resp = user_client.post(
        "/api/v1/care-circle/invite/",
        {"owner": spoofed, "owner_id": spoofed, "supporter_email": other_user.email},
        format="json",
    )
    assert invite_resp.status_code == 201
    assert CareCircleMembership.objects.get(id=invite_resp.json()["id"]).owner_id == user.id


@pytest.mark.django_db
def test_privacy_safe_logging_never_leaks_sensitive_data(api_client, caplog):
    requests_logger = logging.getLogger("apps.requests")
    requests_logger.addHandler(caplog.handler)
    try:
        caplog.set_level(logging.INFO, logger="apps.requests")
        sensitive_journal = "ULTRA_SECRET_JOURNAL_PHRASE_XYZ"
        secret_password = "SuperSecretPassword999!"

        reg = api_client.post(
            "/api/v1/auth/register/",
            {"email": "privacy@example.com", "password": secret_password, "full_name": "Privacy"},
            format="json",
        )
        assert reg.status_code == 201
        access_token = reg.json()["access"]

        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
        obs = api_client.post(
            "/api/v1/observations/",
            {
                "observed_date": date.today().isoformat(),
                "journal_text": sensitive_journal,
                "mood_record": {"rating": 2, "label": "overwhelmed"},
            },
            format="json",
        )
        assert obs.status_code == 201
    finally:
        requests_logger.removeHandler(caplog.handler)

    joined_logs = "\n".join(rec.getMessage() for rec in caplog.records)
    assert "http_request method=POST path=/api/v1/observations/ status=201" in joined_logs
    assert sensitive_journal not in joined_logs
    assert secret_password not in joined_logs
    assert access_token not in joined_logs
    assert "privacy@example.com" not in joined_logs


def test_privacy_safe_filter_redacts_dict_and_bearer_tokens():
    log_filter = PrivacySafeFilter()
    record = logging.LogRecord(
        name="test",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg="Auth header Bearer abc.def.ghi",
        args=(),
        exc_info=None,
    )
    log_filter.filter(record)
    assert "abc.def.ghi" not in record.msg
    assert "Bearer [REDACTED]" in record.msg

    dict_record = logging.LogRecord(
        name="test",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg={"journal_text": "private", "password": "secret", "status": "ok"},
        args=(),
        exc_info=None,
    )
    log_filter.filter(dict_record)
    assert dict_record.msg["journal_text"] == "[REDACTED]"
    assert dict_record.msg["password"] == "[REDACTED]"
    assert dict_record.msg["status"] == "ok"
