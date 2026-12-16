"""App configuration for user notifications."""
from django.apps import AppConfig


class NotificationsConfig(AppConfig):
    """Notifications app owning Notification records and read-state controls."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.notifications"
