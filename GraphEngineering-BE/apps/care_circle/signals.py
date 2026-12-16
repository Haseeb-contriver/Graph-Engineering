"""Signal handlers linking pending Care Circle invitations upon user registration."""
from django.conf import settings
from django.db.models.signals import post_save
from django.dispatch import receiver

from apps.notifications.models import NotificationType
from apps.notifications.services import create_notification

from .models import CareCircleMembership, MembershipStatus


@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def attach_pending_care_circle_invites(sender, instance, created: bool, **kwargs) -> None:
    """Link pre-existing pending Care Circle invitations matching a newly created user's email."""
    if not created or not instance.email:
        return
    pending_invites = CareCircleMembership.objects.filter(
        invited_email=instance.email.strip().lower(),
        supporter__isnull=True,
        status=MembershipStatus.PENDING,
    )
    for membership in pending_invites:
        if membership.owner_id == instance.id:
            continue
        membership.supporter = instance
        membership.save(update_fields=["supporter", "updated_at"])
        create_notification(
            user=instance,
            notification_type=NotificationType.CARE_CIRCLE_INVITE,
            title="Care Circle invitation received",
            message="You have been invited to join a personal Care Circle.",
            related_object_type="care_circle_membership",
            related_object_id=membership.id,
        )
