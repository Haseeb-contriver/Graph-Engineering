"""Serializers for daily observations and linked wellness metrics."""
from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from apps.core.utils import validate_not_future_date

from .models import EnergyRecord, MoodRecord, Observation, SleepRecord, StressRecord


class MoodRecordSerializer(serializers.ModelSerializer):
    """Serializer for MoodRecord (1-10 rating)."""

    rating = serializers.IntegerField(min_value=1, max_value=10)

    class Meta:
        model = MoodRecord
        fields = ("id", "rating", "label", "notes", "created_at", "updated_at")
        read_only_fields = ("id", "created_at", "updated_at")


class StressRecordSerializer(serializers.ModelSerializer):
    """Serializer for StressRecord (1-10 rating)."""

    rating = serializers.IntegerField(min_value=1, max_value=10)

    class Meta:
        model = StressRecord
        fields = ("id", "rating", "triggers", "notes", "created_at", "updated_at")
        read_only_fields = ("id", "created_at", "updated_at")


class EnergyRecordSerializer(serializers.ModelSerializer):
    """Serializer for EnergyRecord (1-10 rating)."""

    rating = serializers.IntegerField(min_value=1, max_value=10)

    class Meta:
        model = EnergyRecord
        fields = ("id", "rating", "notes", "created_at", "updated_at")
        read_only_fields = ("id", "created_at", "updated_at")


class SleepRecordSerializer(serializers.ModelSerializer):
    """Serializer for SleepRecord (0-24h duration, optional 1-10 quality)."""

    duration_hours = serializers.DecimalField(
        max_digits=4,
        decimal_places=2,
        min_value=Decimal("0.00"),
        max_value=Decimal("24.00"),
    )
    quality_rating = serializers.IntegerField(
        min_value=1,
        max_value=10,
        required=False,
        allow_null=True,
    )

    class Meta:
        model = SleepRecord
        fields = (
            "id",
            "duration_hours",
            "quality_rating",
            "bedtime",
            "wake_time",
            "notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")


LINKED_RECORD_SPECS = (
    ("mood_record", MoodRecord),
    ("stress_record", StressRecord),
    ("energy_record", EnergyRecord),
    ("sleep_record", SleepRecord),
)


class ObservationSerializer(serializers.ModelSerializer):
    """Serializer supporting atomic creation/update of Observation and linked metric records."""

    fatigue_level = serializers.IntegerField(
        min_value=1,
        max_value=10,
        required=False,
        allow_null=True,
    )
    mood_record = MoodRecordSerializer(required=False, allow_null=True)
    stress_record = StressRecordSerializer(required=False, allow_null=True)
    energy_record = EnergyRecordSerializer(required=False, allow_null=True)
    sleep_record = SleepRecordSerializer(required=False, allow_null=True)

    class Meta:
        model = Observation
        fields = (
            "id",
            "observed_date",
            "journal_text",
            "fatigue_level",
            "notes",
            "mood_record",
            "stress_record",
            "energy_record",
            "sleep_record",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_observed_date(self, value):
        return validate_not_future_date(value, "observed_date")

    def _sync_linked_records(self, observation: Observation, record_payloads: dict) -> None:
        for field_name, model_cls in LINKED_RECORD_SPECS:
            if field_name not in record_payloads:
                continue
            payload = record_payloads[field_name]
            if payload is None:
                model_cls.objects.filter(observation=observation).delete()
            else:
                model_cls.objects.update_or_create(
                    observation=observation,
                    defaults={**payload, "user": observation.user},
                )

    @transaction.atomic
    def create(self, validated_data):
        record_payloads = {
            field_name: validated_data.pop(field_name)
            for field_name, _ in LINKED_RECORD_SPECS
            if field_name in validated_data
        }
        observation = Observation.objects.create(**validated_data)
        self._sync_linked_records(observation, record_payloads)
        return Observation.objects.select_related(
            "mood_record", "stress_record", "energy_record", "sleep_record"
        ).get(pk=observation.pk)

    @transaction.atomic
    def update(self, instance, validated_data):
        record_payloads = {
            field_name: validated_data.pop(field_name)
            for field_name, _ in LINKED_RECORD_SPECS
            if field_name in validated_data
        }
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        self._sync_linked_records(instance, record_payloads)
        return Observation.objects.select_related(
            "mood_record", "stress_record", "energy_record", "sleep_record"
        ).get(pk=instance.pk)
