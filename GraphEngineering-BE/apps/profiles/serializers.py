"""Serializers for wellness profile, daily routine, stressors, and onboarding."""
from zoneinfo import available_timezones

from django.db import transaction
from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from .models import DailyRoutine, StressorCategory, UserStressor, WellnessProfile

VALID_TIMEZONES = available_timezones()


def _validate_iana_timezone(value: str) -> str:
    if value not in VALID_TIMEZONES:
        raise serializers.ValidationError("Invalid IANA timezone identifier.")
    return value


def _validate_dict_preferences(value) -> dict:
    if not isinstance(value, dict):
        raise serializers.ValidationError("support_preferences must be a JSON object.")
    return value


class DailyRoutineSerializer(serializers.ModelSerializer):
    """Serializer for the user's baseline daily routine."""

    class Meta:
        model = DailyRoutine
        fields = (
            "id",
            "wake_time",
            "sleep_time",
            "target_sleep_hours",
            "work_schedule",
            "morning_routine",
            "evening_routine",
            "notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")


class UserStressorSerializer(serializers.ModelSerializer):
    """Serializer for user-identified baseline stressors."""

    class Meta:
        model = UserStressor
        fields = (
            "id",
            "name",
            "category",
            "severity",
            "notes",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Stressor name cannot be blank.")
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user and user.is_authenticated:
            qs = UserStressor.objects.filter(user=user, name__iexact=cleaned)
            if self.instance is not None:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError("You already have a stressor with this name.")
        return cleaned


class OnboardingStressorItemSerializer(serializers.Serializer):
    """Input item schema for stressors submitted during onboarding."""

    name = serializers.CharField(max_length=120)
    category = serializers.ChoiceField(
        choices=StressorCategory.choices,
        default=StressorCategory.OTHER,
    )
    severity = serializers.IntegerField(min_value=1, max_value=5, default=3)
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    is_active = serializers.BooleanField(default=True)

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Stressor name cannot be blank.")
        return cleaned


class WellnessProfileSerializer(serializers.ModelSerializer):
    """Full profile serializer including nested read-only routine and stressors."""

    daily_routine = serializers.SerializerMethodField()
    stressors = serializers.SerializerMethodField()

    class Meta:
        model = WellnessProfile
        fields = (
            "id",
            "display_name",
            "timezone",
            "wellness_focus",
            "preferred_check_in_time",
            "support_preferences",
            "notifications_enabled",
            "onboarding_completed",
            "onboarding_completed_at",
            "daily_routine",
            "stressors",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "onboarding_completed",
            "onboarding_completed_at",
            "daily_routine",
            "stressors",
            "created_at",
            "updated_at",
        )

    def validate_timezone(self, value: str) -> str:
        return _validate_iana_timezone(value)

    def validate_support_preferences(self, value) -> dict:
        return _validate_dict_preferences(value)

    @extend_schema_field(DailyRoutineSerializer(allow_null=True))
    def get_daily_routine(self, obj: WellnessProfile):
        routine = DailyRoutine.objects.filter(user=obj.user).first()
        if routine is None:
            return None
        return DailyRoutineSerializer(routine).data

    @extend_schema_field(UserStressorSerializer(many=True))
    def get_stressors(self, obj: WellnessProfile):
        stressors = UserStressor.objects.filter(user=obj.user)
        return UserStressorSerializer(stressors, many=True).data


class OnboardingSerializer(serializers.Serializer):
    """Atomic onboarding submission updating profile, routine, stressors, and completion status."""

    display_name = serializers.CharField(max_length=120, required=False, allow_blank=True)
    timezone = serializers.CharField(max_length=64, required=False)
    wellness_focus = serializers.CharField(max_length=255, required=False, allow_blank=True)
    preferred_check_in_time = serializers.TimeField(required=False, allow_null=True)
    support_preferences = serializers.JSONField(required=False)
    notifications_enabled = serializers.BooleanField(required=False)
    daily_routine = DailyRoutineSerializer(required=False)
    stressors = OnboardingStressorItemSerializer(many=True, required=False)
    complete = serializers.BooleanField(required=False, default=True)

    def validate_timezone(self, value: str) -> str:
        return _validate_iana_timezone(value)

    def validate_support_preferences(self, value) -> dict:
        return _validate_dict_preferences(value)

    def validate_stressors(self, items: list[dict]) -> list[dict]:
        seen: set[str] = set()
        for item in items:
            key = item["name"].strip().lower()
            if key in seen:
                raise serializers.ValidationError(
                    f"Duplicate stressor '{item['name']}' in onboarding payload."
                )
            seen.add(key)
        return items

    @transaction.atomic
    def save(self, **kwargs) -> WellnessProfile:
        user = self.context["request"].user
        data = dict(self.validated_data)

        routine_data = data.pop("daily_routine", None)
        stressors_data = data.pop("stressors", None)
        complete = data.pop("complete", True)

        profile, _ = WellnessProfile.objects.get_or_create(
            user=user,
            defaults={"display_name": user.full_name},
        )
        for field in (
            "display_name",
            "timezone",
            "wellness_focus",
            "preferred_check_in_time",
            "support_preferences",
            "notifications_enabled",
        ):
            if field in data:
                setattr(profile, field, data[field])

        if complete:
            profile.onboarding_completed = True
            if profile.onboarding_completed_at is None:
                profile.onboarding_completed_at = timezone.now()

        profile.save()

        if routine_data is not None:
            DailyRoutine.objects.update_or_create(
                user=user,
                defaults=routine_data,
            )

        if stressors_data is not None:
            UserStressor.objects.filter(user=user).delete()
            UserStressor.objects.bulk_create(
                [UserStressor(user=user, **item) for item in stressors_data]
            )

        return profile
