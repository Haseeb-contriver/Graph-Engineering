"""Tests for Care Circle invite, accept/decline, granular permissions, and revocation."""
from datetime import date
from decimal import Decimal

import pytest

from apps.care_circle.models import CareCircleMembership, CareCirclePermission, MembershipStatus
from apps.notifications.models import Notification, NotificationType

from .factories import (
    ActivityLogFactory,
    EnergyRecordFactory,
    GoalFactory,
    MoodRecordFactory,
    ObservationFactory,
    SleepRecordFactory,
    StressRecordFactory,
)


@pytest.mark.django_db
def test_care_circle_default_permissions_all_false_and_invite_notifications(
    user_client, supporter_client, other_client, user, supporter_user
):
    # Cannot self-invite
    self_invite = user_client.post(
        "/api/v1/care-circle/invite/",
        {"supporter_email": user.email},
        format="json",
    )
    assert self_invite.status_code == 400

    # Invite supporter with default permissions
    invite_resp = user_client.post(
        "/api/v1/care-circle/invite/",
        {"supporter_email": supporter_user.email, "relationship_label": "Sister"},
        format="json",
    )
    assert invite_resp.status_code == 201
    membership_id = invite_resp.json()["id"]
    perms = invite_resp.json()["permissions"]
    assert all(
        perms[flag] is False
        for flag in (
            "allow_mood",
            "allow_stress",
            "allow_energy",
            "allow_sleep",
            "allow_activities",
            "allow_goals",
            "allow_journals",
        )
    )

    # Duplicate active/pending invite prevented
    dup_invite = user_client.post(
        "/api/v1/care-circle/invite/",
        {"supporter_email": supporter_user.email},
        format="json",
    )
    assert dup_invite.status_code == 400

    # Supporter received notification
    assert Notification.objects.filter(
        user=supporter_user,
        notification_type=NotificationType.CARE_CIRCLE_INVITE,
        related_object_id=membership_id,
    ).exists()

    # Pending membership blocks shared-summary (403)
    pending_summary = supporter_client.get(
        f"/api/v1/care-circle/{membership_id}/shared-summary/"
    )
    assert pending_summary.status_code == 403

    # Owner cannot accept own invite (403); unrelated user gets 404
    assert user_client.post(f"/api/v1/care-circle/{membership_id}/accept/").status_code == 403
    assert other_client.post(f"/api/v1/care-circle/{membership_id}/accept/").status_code == 404
    assert other_client.get(f"/api/v1/care-circle/{membership_id}/").status_code == 404

    # Supporter declines -> owner notified -> re-invite allowed
    decline_resp = supporter_client.post(f"/api/v1/care-circle/{membership_id}/decline/")
    assert decline_resp.status_code == 200
    assert decline_resp.json()["status"] == MembershipStatus.DECLINED
    assert Notification.objects.filter(
        user=user,
        notification_type=NotificationType.CARE_CIRCLE_DECLINED,
        related_object_id=membership_id,
    ).exists()

    reinvite = user_client.post(
        "/api/v1/care-circle/invite/",
        {"supporter_email": supporter_user.email, "relationship_label": "Sister"},
        format="json",
    )
    assert reinvite.status_code == 201


@pytest.mark.django_db
def test_care_circle_pre_registration_invite_attaches_on_signup(api_client, user_client, user):
    invite_resp = user_client.post(
        "/api/v1/care-circle/invite/",
        {"supporter_email": "future_supporter@example.com", "relationship_label": "Friend"},
        format="json",
    )
    assert invite_resp.status_code == 201
    membership_id = invite_resp.json()["id"]
    assert invite_resp.json()["supporter_id"] is None

    reg_resp = api_client.post(
        "/api/v1/auth/register/",
        {
            "email": "future_supporter@example.com",
            "password": "StrongPassword123!",
            "full_name": "Future Supporter",
        },
        format="json",
    )
    assert reg_resp.status_code == 201
    new_supporter_id = reg_resp.json()["user"]["id"]

    membership = CareCircleMembership.objects.get(id=membership_id)
    assert str(membership.supporter_id) == new_supporter_id
    assert Notification.objects.filter(
        user_id=new_supporter_id,
        notification_type=NotificationType.CARE_CIRCLE_INVITE,
    ).exists()


@pytest.mark.django_db
def test_care_circle_granular_permissions_and_revocation(
    user_client, supporter_client, other_client, user, supporter_user
):
    # Create rich owner wellness data
    obs = ObservationFactory(
        user=user,
        observed_date=date.today(),
        journal_text="Deeply private journal entry.",
        fatigue_level=6,
    )
    MoodRecordFactory(observation=obs, rating=7, label="steady")
    StressRecordFactory(observation=obs, rating=5, triggers="deadlines")
    EnergyRecordFactory(observation=obs, rating=6)
    SleepRecordFactory(observation=obs, duration_hours=Decimal("7.00"), quality_rating=7)
    ActivityLogFactory(
        user=user,
        performed_date=date.today(),
        duration_minutes=30,
        notes="Private note",
    )
    GoalFactory(user=user, title="Walk 30 mins daily")

    invite_resp = user_client.post(
        "/api/v1/care-circle/invite/",
        {"supporter_email": supporter_user.email},
        format="json",
    )
    membership_id = invite_resp.json()["id"]

    # Accept invitation -> active
    accept_resp = supporter_client.post(f"/api/v1/care-circle/{membership_id}/accept/")
    assert accept_resp.status_code == 200
    assert accept_resp.json()["status"] == MembershipStatus.ACTIVE
    assert Notification.objects.filter(
        user=user,
        notification_type=NotificationType.CARE_CIRCLE_ACCEPTED,
    ).exists()

    # Supporter cannot escalate own permissions
    escalate = supporter_client.patch(
        f"/api/v1/care-circle/{membership_id}/permissions/",
        {"allow_journals": True, "allow_mood": True},
        format="json",
    )
    assert escalate.status_code == 403
    assert CareCirclePermission.objects.get(membership_id=membership_id).allow_journals is False

    # Owner cannot view supporter's shared-summary endpoint
    assert (
        user_client.get(f"/api/v1/care-circle/{membership_id}/shared-summary/").status_code
        == 403
    )
    # Unrelated user cannot view shared-summary
    assert (
        other_client.get(f"/api/v1/care-circle/{membership_id}/shared-summary/").status_code
        == 404
    )

    # With all permissions False, shared-summary exposes NO observations, activities, or goals
    empty_summary = supporter_client.get(f"/api/v1/care-circle/{membership_id}/shared-summary/")
    assert empty_summary.status_code == 200
    empty_data = empty_summary.json()
    assert empty_data["observations"] is None
    assert empty_data["activities"] is None
    assert empty_data["goals"] is None

    # Owner enables ONLY allow_mood=True and allow_goals=True
    perm_update = user_client.patch(
        f"/api/v1/care-circle/{membership_id}/permissions/",
        {"allow_mood": True, "allow_goals": True},
        format="json",
    )
    assert perm_update.status_code == 200

    partial_summary = supporter_client.get(f"/api/v1/care-circle/{membership_id}/shared-summary/")
    assert partial_summary.status_code == 200
    pdata = partial_summary.json()
    assert len(pdata["observations"]) == 1
    obs_item = pdata["observations"][0]
    assert obs_item["mood_record"] == {"rating": 7, "label": "steady"}
    assert "journal_text" not in obs_item
    assert "stress_record" not in obs_item
    assert "energy_record" not in obs_item
    assert "sleep_record" not in obs_item
    assert "fatigue_level" not in obs_item
    assert pdata["activities"] is None
    assert len(pdata["goals"]) == 1
    assert pdata["goals"][0]["title"] == "Walk 30 mins daily"

    # Owner enables allow_journals=True and allow_activities=True, then disables allow_journals
    user_client.patch(
        f"/api/v1/care-circle/{membership_id}/permissions/",
        {"allow_journals": True, "allow_activities": True},
        format="json",
    )
    with_journal = supporter_client.get(
        f"/api/v1/care-circle/{membership_id}/shared-summary/"
    ).json()
    assert with_journal["observations"][0]["journal_text"] == "Deeply private journal entry."
    assert len(with_journal["activities"]) == 1
    assert with_journal["activities"][0]["notes"] == "Private note"

    user_client.patch(
        f"/api/v1/care-circle/{membership_id}/permissions/",
        {"allow_journals": False},
        format="json",
    )
    without_journal = supporter_client.get(
        f"/api/v1/care-circle/{membership_id}/shared-summary/"
    ).json()
    assert "journal_text" not in without_journal["observations"][0]
    assert "notes" not in without_journal["activities"][0]

    # Owner revokes membership -> supporter immediately blocked from shared-summary
    revoke_resp = user_client.post(f"/api/v1/care-circle/{membership_id}/revoke/")
    assert revoke_resp.status_code == 200
    assert revoke_resp.json()["status"] == MembershipStatus.REVOKED
    assert Notification.objects.filter(
        user=supporter_user,
        notification_type=NotificationType.CARE_CIRCLE_REVOKED,
    ).exists()

    after_revoke = supporter_client.get(f"/api/v1/care-circle/{membership_id}/shared-summary/")
    assert after_revoke.status_code == 403

    # Cannot update permissions on revoked membership
    assert user_client.patch(
        f"/api/v1/care-circle/{membership_id}/permissions/",
        {"allow_mood": False},
        format="json",
    ).status_code == 400
