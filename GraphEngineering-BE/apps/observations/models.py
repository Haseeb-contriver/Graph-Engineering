"""Models for daily wellness observations and linked mood/stress/energy/sleep records."""
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.core.models import TimeStampedUUIDModel

RATING_VALIDATORS = [MinValueValidator(1), MaxValueValidator(10)]


class Observation(TimeStampedUUIDModel):
    """Daily personal wellness observation and optional journal entry."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="observations",
    )
    observed_date = models.DateField(db_index=True)
    journal_text = models.TextField(blank=True, default="")
    fatigue_level = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=RATING_VALIDATORS,
    )
    notes = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-observed_date", "-created_at"]
        indexes = [
            models.Index(fields=["user", "-observed_date"]),
        ]

    def __str__(self) -> str:
        return f"Observation({self.user_id}, {self.observed_date})"


class BaseObservationRecord(TimeStampedUUIDModel):
    """Abstract base for 1-to-1 observation sub-records enforcing user consistency."""

    notes = models.TextField(blank=True, default="")

    class Meta:
        abstract = True

    def clean(self) -> None:
        super().clean()
        if (
            getattr(self, "observation_id", None)
            and getattr(self, "user_id", None)
            and self.user_id != self.observation.user_id
        ):
            raise ValidationError("Record user must match the linked observation owner.")

    def save(self, *args, **kwargs):
        if getattr(self, "observation_id", None) and not getattr(self, "user_id", None):
            self.user_id = self.observation.user_id
        self.full_clean()
        super().save(*args, **kwargs)


class MoodRecord(BaseObservationRecord):
    """Mood rating (1-10) and qualitative label linked to an Observation."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="mood_records",
    )
    observation = models.OneToOneField(
        Observation,
        on_delete=models.CASCADE,
        related_name="mood_record",
    )
    rating = models.PositiveSmallIntegerField(validators=RATING_VALIDATORS)
    label = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ["-created_at"]


class StressRecord(BaseObservationRecord):
    """Stress rating (1-10) and optional trigger notes linked to an Observation."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="stress_records",
    )
    observation = models.OneToOneField(
        Observation,
        on_delete=models.CASCADE,
        related_name="stress_record",
    )
    rating = models.PositiveSmallIntegerField(validators=RATING_VALIDATORS)
    triggers = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        ordering = ["-created_at"]


class EnergyRecord(BaseObservationRecord):
    """Energy rating (1-10) linked to an Observation."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="energy_records",
    )
    observation = models.OneToOneField(
        Observation,
        on_delete=models.CASCADE,
        related_name="energy_record",
    )
    rating = models.PositiveSmallIntegerField(validators=RATING_VALIDATORS)

    class Meta:
        ordering = ["-created_at"]


class SleepRecord(BaseObservationRecord):
    """Sleep duration (0-24h) and optional quality/timing linked to an Observation."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="sleep_records",
    )
    observation = models.OneToOneField(
        Observation,
        on_delete=models.CASCADE,
        related_name="sleep_record",
    )
    duration_hours = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal("0.00")),
            MaxValueValidator(Decimal("24.00")),
        ],
    )
    quality_rating = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=RATING_VALIDATORS,
    )
    bedtime = models.TimeField(null=True, blank=True)
    wake_time = models.TimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
