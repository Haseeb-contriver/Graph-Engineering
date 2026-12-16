"""Business logic and permission-enforced shared summary builder for Care Circle."""
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.activities.models import ActivityLog
from apps.core.utils import filter_by_date_range
from apps.goals.models import Goal, GoalStatus
from apps.notifications.models import NotificationType
from apps.notifications.services import create_notification
from apps.observations.models import Observation
from apps.profiles.models import WellnessProfile

from .models import CareCircleMembership, CareCirclePermission, MembershipStatus

User = get_user_model()

PERMISSION_FIELDS = (
    "allow_mood",
    "allow_stress",
    "allow_energy",
    "allow_sleep",
    "allow_activities",
    "allow_goals",
    "allow_journals",
)


def _get_display_name(user) -> str:
    profile = WellnessProfile.objects.filter(user=user).only("display_name").first()
    if profile and profile.display_name:
        return profile.display_name
    if user.full_name:
        return user.full_name
    return "Care Circle Member"


@transaction.atomic
def create_invitation(
    *,
    owner,
    invited_email: str,
    relationship_label: str = "",
    permissions_data: dict | None = None,
) -> CareCircleMembership:
    """Create a pending Care Circle invitation with opt-in permissions defaulting to False."""
    normalized_email = invited_email.strip().lower()
    if normalized_email == owner.email.strip().lower():
        raise ValidationError(
            {"supporter_email": "You cannot invite yourself to your Care Circle."}
        )

    duplicate_exists = CareCircleMembership.objects.filter(
        owner=owner,
        invited_email=normalized_email,
        status__in=[MembershipStatus.PENDING, MembershipStatus.ACTIVE],
    ).exists()
    if duplicate_exists:
        raise ValidationError(
            {"supporter_email": "An active or pending invitation already exists for this email."}
        )

    supporter = User.objects.filter(email=normalized_email).first()
    membership = CareCircleMembership.objects.create(
        owner=owner,
        supporter=supporter,
        invited_email=normalized_email,
        relationship_label=relationship_label.strip(),
        status=MembershipStatus.PENDING,
    )

    perm_kwargs = {
        field: bool((permissions_data or {}).get(field, False))
        for field in PERMISSION_FIELDS
    }
    CareCirclePermission.objects.create(membership=membership, **perm_kwargs)

    if supporter is not None:
        create_notification(
            user=supporter,
            notification_type=NotificationType.CARE_CIRCLE_INVITE,
            title="Care Circle invitation received",
            message="You have been invited to join a personal Care Circle.",
            related_object_type="care_circle_membership",
            related_object_id=membership.id,
        )

    return membership


@transaction.atomic
def accept_invitation(*, membership: CareCircleMembership, actor) -> CareCircleMembership:
    """Accept a pending Care Circle invitation as the invited supporter."""
    if membership.supporter_id != actor.id:
        raise PermissionDenied("Only the invited supporter can accept this invitation.")
    if membership.status != MembershipStatus.PENDING:
        raise ValidationError({"status": "Only pending invitations can be accepted."})

    membership.status = MembershipStatus.ACTIVE
    membership.responded_at = timezone.now()
    membership.save(update_fields=["status", "responded_at", "updated_at"])

    create_notification(
        user=membership.owner,
        notification_type=NotificationType.CARE_CIRCLE_ACCEPTED,
        title="Care Circle invitation accepted",
        message="Your Care Circle invitation was accepted.",
        related_object_type="care_circle_membership",
        related_object_id=membership.id,
    )
    return membership


@transaction.atomic
def decline_invitation(*, membership: CareCircleMembership, actor) -> CareCircleMembership:
    """Decline a pending Care Circle invitation as the invited supporter."""
    if membership.supporter_id != actor.id:
        raise PermissionDenied("Only the invited supporter can decline this invitation.")
    if membership.status != MembershipStatus.PENDING:
        raise ValidationError({"status": "Only pending invitations can be declined."})

    membership.status = MembershipStatus.DECLINED
    membership.responded_at = timezone.now()
    membership.save(update_fields=["status", "responded_at", "updated_at"])

    create_notification(
        user=membership.owner,
        notification_type=NotificationType.CARE_CIRCLE_DECLINED,
        title="Care Circle invitation declined",
        message="Your Care Circle invitation was declined.",
        related_object_type="care_circle_membership",
        related_object_id=membership.id,
    )
    return membership


@transaction.atomic
def update_permissions(
    *,
    membership: CareCircleMembership,
    actor,
    permissions_data: dict,
) -> CareCirclePermission:
    """Update granular Care Circle permissions strictly as the data owner."""
    if membership.owner_id != actor.id:
        raise PermissionDenied("Only the Care Circle owner can modify sharing permissions.")
    if membership.status not in {MembershipStatus.PENDING, MembershipStatus.ACTIVE}:
        raise ValidationError({"status": "Cannot modify permissions on an inactive membership."})

    permissions_obj, _ = CareCirclePermission.objects.get_or_create(membership=membership)
    for field in PERMISSION_FIELDS:
        if field in permissions_data:
            setattr(permissions_obj, field, bool(permissions_data[field]))
    permissions_obj.save()
    return permissions_obj


@transaction.atomic
def revoke_membership(*, membership: CareCircleMembership, actor) -> CareCircleMembership:
    """Revoke a pending or active Care Circle membership as owner or supporter."""
    if actor.id not in {membership.owner_id, membership.supporter_id}:
        raise PermissionDenied("You are not authorized to revoke this membership.")
    if membership.status not in {MembershipStatus.PENDING, MembershipStatus.ACTIVE}:
        raise ValidationError({"status": "Membership is already inactive."})

    membership.status = MembershipStatus.REVOKED
    membership.revoked_at = timezone.now()
    membership.revoked_by = actor
    membership.save(update_fields=["status", "revoked_at", "revoked_by", "updated_at"])

    recipient = membership.supporter if actor.id == membership.owner_id else membership.owner
    create_notification(
        user=recipient,
        notification_type=NotificationType.CARE_CIRCLE_REVOKED,
        title="Care Circle access revoked",
        message="A Care Circle sharing connection has been revoked.",
        related_object_type="care_circle_membership",
        related_object_id=membership.id,
    )
    return membership


def build_shared_summary(
    *,
    membership: CareCircleMembership,
    actor,
    start_date_raw: str | None = None,
    end_date_raw: str | None = None,
) -> dict:
    """Build a permission-enforced shared summary strictly for an active supporter."""
    if membership.supporter_id != actor.id:
        raise PermissionDenied("Only the invited supporter may access the shared summary.")
    if membership.status != MembershipStatus.ACTIVE:
        raise PermissionDenied("Shared summary is only accessible while membership is active.")

    perm, _ = CareCirclePermission.objects.get_or_create(membership=membership)
    permissions_payload = {field: getattr(perm, field) for field in PERMISSION_FIELDS}

    allow_any_observation = any(
        (
            perm.allow_mood,
            perm.allow_stress,
            perm.allow_energy,
            perm.allow_sleep,
            perm.allow_journals,
        )
    )

    observations_payload = None
    if allow_any_observation:
        select_fields = []
        if perm.allow_mood:
            select_fields.append("mood_record")
        if perm.allow_stress:
            select_fields.append("stress_record")
        if perm.allow_energy:
            select_fields.append("energy_record")
        if perm.allow_sleep:
            select_fields.append("sleep_record")

        obs_qs = Observation.objects.filter(user=membership.owner)
        if select_fields:
            obs_qs = obs_qs.select_related(*select_fields)
        obs_qs = filter_by_date_range(obs_qs, "observed_date", start_date_raw, end_date_raw)[:30]

        observations_payload = []
        for obs in obs_qs:
            item: dict = {
                "id": str(obs.id),
                "observed_date": obs.observed_date.isoformat(),
            }
            if perm.allow_mood:
                mood = getattr(obs, "mood_record", None)
                item["mood_record"] = (
                    {"rating": mood.rating, "label": mood.label} if mood else None
                )
            if perm.allow_stress:
                stress = getattr(obs, "stress_record", None)
                item["stress_record"] = (
                    {"rating": stress.rating, "triggers": stress.triggers} if stress else None
                )
            if perm.allow_energy:
                energy = getattr(obs, "energy_record", None)
                item["fatigue_level"] = obs.fatigue_level
                item["energy_record"] = {"rating": energy.rating} if energy else None
            if perm.allow_sleep:
                sleep = getattr(obs, "sleep_record", None)
                item["sleep_record"] = (
                    {
                        "duration_hours": str(sleep.duration_hours),
                        "quality_rating": sleep.quality_rating,
                        "bedtime": sleep.bedtime.isoformat() if sleep.bedtime else None,
                        "wake_time": sleep.wake_time.isoformat() if sleep.wake_time else None,
                    }
                    if sleep
                    else None
                )
            if perm.allow_journals:
                item["journal_text"] = obs.journal_text
            observations_payload.append(item)

    activities_payload = None
    if perm.allow_activities:
        logs_qs = ActivityLog.objects.select_related("activity").filter(user=membership.owner)
        logs_qs = filter_by_date_range(logs_qs, "performed_date", start_date_raw, end_date_raw)[:30]
        activities_payload = []
        for log in logs_qs:
            entry = {
                "id": str(log.id),
                "activity_name": log.activity.name,
                "activity_category": log.activity.category,
                "performed_date": log.performed_date.isoformat(),
                "duration_minutes": log.duration_minutes,
                "intensity": log.intensity,
            }
            if perm.allow_journals:
                entry["notes"] = log.notes
            activities_payload.append(entry)

    goals_payload = None
    if perm.allow_goals:
        goals_qs = (
            Goal.objects.filter(user=membership.owner)
            .exclude(status=GoalStatus.ARCHIVED)
            [:30]
        )
        goals_payload = [
            {
                "id": str(goal.id),
                "title": goal.title,
                "category": goal.category,
                "status": goal.status,
                "target_value": str(goal.target_value) if goal.target_value is not None else None,
                "current_value": str(goal.current_value),
                "unit": goal.unit,
                "start_date": goal.start_date.isoformat(),
                "target_date": goal.target_date.isoformat() if goal.target_date else None,
            }
            for goal in goals_qs
        ]

    return {
        "membership_id": str(membership.id),
        "status": membership.status,
        "owner_display_name": _get_display_name(membership.owner),
        "relationship_label": membership.relationship_label,
        "permissions": permissions_payload,
        "observations": observations_payload,
        "activities": activities_payload,
        "goals": goals_payload,
    }
