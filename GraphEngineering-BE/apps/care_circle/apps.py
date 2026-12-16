"""App configuration for Care Circle sharing and permissions."""
from django.apps import AppConfig


class CareCircleConfig(AppConfig):
    """Care Circle app owning supporter memberships, permissions, and shared summaries."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.care_circle"

    def ready(self) -> None:
        from . import signals  # noqa: F401
