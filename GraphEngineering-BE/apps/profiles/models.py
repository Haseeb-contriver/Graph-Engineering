"""Models for user wellness profile, daily routine, and baseline stressors."""
from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.core.models import TimeStampedUUIDModel


class StressorCategory(models.TextChoices):
    """Supported baseline stressor categories."""

    WORK = "work", "Work"
    ACADEMIC = "academic", "Academic"
    RELATIONSHIPS = "relationships", "Relationships"
    FINANCES = "finances", "Finances"
    HEALTH = "health", "Health"
    SLEEP = "sleep", "Sleep"
    ENVIRONMENT = "environment", "Environment"
    OTHER = "other", "Other"


class WellnessProfile(TimeStampedUUIDModel):
    """Personal wellness preferences and onboarding completion state."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="wellness_profile",
    )
    display_name = models.CharField(max_length=120, blank=True, default="")
    timezone = models.CharField(max_length=64, default="UTC")
    wellness_focus = models.CharField(max_length=255, blank=True, default="")
    preferred_check_in_time = models.TimeField(null=True, blank=True)
    support_preferences = models.JSONField(default=dict, blank=True)
    notifications_enabled = models.BooleanField(default=True)
    onboarding_completed = models.BooleanField(default=False)
    onboarding_completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"WellnessProfile({self.user_id})"


class DailyRoutine(TimeStampedUUIDModel):
    """Baseline daily sleep and routine schedule for a user."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="daily_routine",
    )
    wake_time = models.TimeField(null=True, blank=True)
    sleep_time = models.TimeField(null=True, blank=True)
    target_sleep_hours = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal("1.00")),
            MaxValueValidator(Decimal("24.00")),
        ],
    )
    work_schedule = models.CharField(max_length=100, blank=True, default="")
    morning_routine = models.TextField(blank=True, default="")
    evening_routine = models.TextField(blank=True, default="")
    notes = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"DailyRoutine({self.user_id})"


class UserStressor(TimeStampedUUIDModel):
    """User-identified recurring stressor with baseline severity (1-5)."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="stressors",
    )
    name = models.CharField(max_length=120)
    category = models.CharField(
        max_length=64,
        choices=StressorCategory.choices,
        default=StressorCategory.OTHER,
    )
    severity = models.PositiveSmallIntegerField(
        default=3,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    notes = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-severity", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "name"],
                name="uniq_user_stressor_name",
            )
        ]

    def save(self, *args, **kwargs):
        self.name = self.name.strip()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"UserStressor({self.user_id}, {self.name})"
