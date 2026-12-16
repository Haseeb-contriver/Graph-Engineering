"""App configuration for activities and activity logs."""
from django.apps import AppConfig


class ActivitiesConfig(AppConfig):
    """Activities app owning system/custom Activity catalog and ActivityLog."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.activities"
