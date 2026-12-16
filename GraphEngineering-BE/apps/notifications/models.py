"""Notification model for Care Circle events and supportive reminders."""
from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.core.models import TimeStampedUUIDModel


class NotificationType(models.TextChoices):
    """Supported notification event types."""

    CARE_CIRCLE_INVITE = "care_circle_invite", "Care Circle Invite"
    CARE_CIRCLE_ACCEPTED = "care_circle_accepted", "Care Circle Accepted"
    CARE_CIRCLE_DECLINED = "care_circle_declined", "Care Circle Declined"
    CARE_CIRCLE_REVOKED = "care_circle_revoked", "Care Circle Revoked"
    GOAL_MILESTONE = "goal_milestone", "Goal Milestone"
    WELLNESS_REMINDER = "wellness_reminder", "Wellness Reminder"
    SYSTEM = "system", "System"


class Notification(TimeStampedUUIDModel):
    """Privacy-safe user notification record."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    notification_type = models.CharField(
        max_length=50,
        choices=NotificationType.choices,
        default=NotificationType.SYSTEM,
        db_index=True,
    )
    title = models.CharField(max_length=180)
    message = models.TextField()
    related_object_type = models.CharField(max_length=50, blank=True, default="")
    related_object_id = models.UUIDField(null=True, blank=True)
    is_read = models.BooleanField(default=False, db_index=True)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "is_read", "-created_at"]),
        ]

    def mark_read(self) -> None:
        if not self.is_read:
            self.is_read = True
            self.read_at = timezone.now()
            self.save(update_fields=["is_read", "read_at", "updated_at"])

    def __str__(self) -> str:
        return f"Notification({self.user_id}, {self.notification_type}, read={self.is_read})"
