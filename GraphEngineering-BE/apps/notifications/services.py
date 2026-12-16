"""Service helpers for creating privacy-safe notifications."""
from .models import Notification


def create_notification(
    *,
    user,
    notification_type: str,
    title: str,
    message: str,
    related_object_type: str = "",
    related_object_id=None,
) -> Notification | None:
    """Create a notification for an existing user."""
    if user is None:
        return None
    return Notification.objects.create(
        user=user,
        notification_type=notification_type,
        title=title,
        message=message,
        related_object_type=related_object_type,
        related_object_id=related_object_id,
    )
