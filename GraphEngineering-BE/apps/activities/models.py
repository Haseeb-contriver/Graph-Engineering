"""Models for wellness activities (system defaults + user custom) and activity logs."""
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q

from apps.core.models import TimeStampedUUIDModel


class ActivityCategory(models.TextChoices):
    """Categories of supportive wellness activities."""

    MOVEMENT = "movement", "Movement"
    MINDFULNESS = "mindfulness", "Mindfulness"
    SOCIAL = "social", "Social"
    REST = "rest", "Rest"
    CREATIVE = "creative", "Creative"
    OUTDOORS = "outdoors", "Outdoors"
    NUTRITION = "nutrition", "Nutrition"
    SELF_CARE = "self_care", "Self Care"
    OTHER = "other", "Other"


class IntensityLevel(models.TextChoices):
    """Perceived intensity level for a logged activity."""

    LOW = "low", "Low"
    MODERATE = "moderate", "Moderate"
    HIGH = "high", "High"


class Activity(TimeStampedUUIDModel):
    """Activity definition: either a read-only system default or a user-custom activity."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="custom_activities",
    )
    name = models.CharField(max_length=120)
    category = models.CharField(
        max_length=64,
        choices=ActivityCategory.choices,
        default=ActivityCategory.OTHER,
    )
    description = models.TextField(blank=True, default="")
    is_system_default = models.BooleanField(default=False, db_index=True)
    default_duration_minutes = models.PositiveIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(1440)],
    )

    class Meta:
        ordering = ["-is_system_default", "name"]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(is_system_default=True, user__isnull=True)
                    | Q(is_system_default=False, user__isnull=False)
                ),
                name="chk_activity_system_or_user",
            ),
            models.UniqueConstraint(
                fields=["user", "name"],
                condition=Q(user__isnull=False),
                name="uniq_user_activity_name",
            ),
            models.UniqueConstraint(
                fields=["name"],
                condition=Q(is_system_default=True),
                name="uniq_system_activity_name",
            ),
        ]

    def save(self, *args, **kwargs):
        self.name = self.name.strip()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"Activity({self.name}, system={self.is_system_default})"


class ActivityLog(TimeStampedUUIDModel):
    """User-logged activity entry optionally linked to a daily Observation."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="activity_logs",
    )
    activity = models.ForeignKey(
        Activity,
        on_delete=models.CASCADE,
        related_name="logs",
    )
    observation = models.ForeignKey(
        "observations.Observation",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="activity_logs",
    )
    performed_date = models.DateField(db_index=True)
    duration_minutes = models.PositiveIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(1440)],
    )
    intensity = models.CharField(
        max_length=16,
        choices=IntensityLevel.choices,
        default=IntensityLevel.MODERATE,
    )
    notes = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-performed_date", "-created_at"]
        indexes = [
            models.Index(fields=["user", "-performed_date"]),
        ]

    def __str__(self) -> str:
        return f"ActivityLog({self.user_id}, {self.performed_date})"
