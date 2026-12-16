"""App configuration for personal wellness goals and progress tracking."""
from django.apps import AppConfig


class GoalsConfig(AppConfig):
    """Goals app owning Goal and GoalProgressLog."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.goals"
