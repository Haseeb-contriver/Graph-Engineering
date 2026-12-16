"""App configuration for daily wellness observations and metric records."""
from django.apps import AppConfig


class ObservationsConfig(AppConfig):
    """Observations app owning Observation and linked metric records."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.observations"
