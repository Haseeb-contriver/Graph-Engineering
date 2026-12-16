"""App configuration for user wellness profiles and onboarding."""
from django.apps import AppConfig


class ProfilesConfig(AppConfig):
    """Profiles app owning WellnessProfile, DailyRoutine, UserStressor, and onboarding."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.profiles"

    def ready(self) -> None:
        from . import signals  # noqa: F401
