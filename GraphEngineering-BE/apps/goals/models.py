"""Models for personal wellness goals and progress logs."""
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone

from apps.core.models import TimeStampedUUIDModel


class GoalCategory(models.TextChoices):
    """Wellness categories for personal goals."""

    SLEEP = "sleep", "Sleep"
    MOOD = "mood", "Mood"
    STRESS = "stress", "Stress"
    MINDFULNESS = "mindfulness", "Mindfulness"
    MOVEMENT = "movement", "Movement"
    SOCIAL = "social", "Social"
    ROUTINE = "routine", "Routine"
    WELLNESS = "wellness", "Wellness"
    OTHER = "other", "Other"


class GoalStatus(models.TextChoices):
    """Lifecycle states for a personal goal."""

    ACTIVE = "active", "Active"
    PAUSED = "paused", "Paused"
    COMPLETED = "completed", "Completed"
    ARCHIVED = "archived", "Archived"


ALLOWED_GOAL_STATUS_TRANSITIONS: dict[str, set[str]] = {
    GoalStatus.ACTIVE: {
        GoalStatus.ACTIVE,
        GoalStatus.PAUSED,
        GoalStatus.COMPLETED,
        GoalStatus.ARCHIVED,
    },
    GoalStatus.PAUSED: {
        GoalStatus.PAUSED,
        GoalStatus.ACTIVE,
        GoalStatus.COMPLETED,
        GoalStatus.ARCHIVED,
    },
    GoalStatus.COMPLETED: {
        GoalStatus.COMPLETED,
        GoalStatus.ACTIVE,
        GoalStatus.ARCHIVED,
    },
    GoalStatus.ARCHIVED: {
        GoalStatus.ARCHIVED,
        GoalStatus.ACTIVE,
    },
}


class Goal(TimeStampedUUIDModel):
    """Personal wellness goal owned by a user with explicit status transitions."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="goals",
    )
    title = models.CharField(max_length=180)
    description = models.TextField(blank=True, default="")
    category = models.CharField(
        max_length=64,
        choices=GoalCategory.choices,
        default=GoalCategory.WELLNESS,
    )
    status = models.CharField(
        max_length=20,
        choices=GoalStatus.choices,
        default=GoalStatus.ACTIVE,
        db_index=True,
    )
    target_value = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    current_value = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    unit = models.CharField(max_length=40, blank=True, default="")
    start_date = models.DateField(default=timezone.localdate)
    target_date = models.DateField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "status"]),
        ]

    def can_transition_to(self, new_status: str) -> bool:
        return new_status in ALLOWED_GOAL_STATUS_TRANSITIONS.get(self.status, set())

    def clean(self) -> None:
        super().clean()
        if self.target_date and self.start_date and self.target_date < self.start_date:
            raise ValidationError({"target_date": "target_date cannot be earlier than start_date."})

    def __str__(self) -> str:
        return f"Goal({self.user_id}, {self.title}, {self.status})"


class GoalProgressLog(TimeStampedUUIDModel):
    """Progress increment recorded against a user's Goal."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="goal_progress_logs",
    )
    goal = models.ForeignKey(
        Goal,
        on_delete=models.CASCADE,
        related_name="progress_logs",
    )
    logged_date = models.DateField(default=timezone.localdate, db_index=True)
    value = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    notes = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-logged_date", "-created_at"]

    def __str__(self) -> str:
        return f"GoalProgressLog({self.goal_id}, +{self.value})"
