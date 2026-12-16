"""App configuration for shared core utilities."""
from django.apps import AppConfig


class CoreConfig(AppConfig):
    """Shared abstract models, permissions, logging, and health utilities."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.core"
