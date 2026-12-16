"""Serializers for activities and activity logs."""
from rest_framework import serializers

from apps.core.utils import validate_not_future_date

from .models import Activity, ActivityLog


class ActivitySerializer(serializers.ModelSerializer):
    """Serializer for system default and user-custom activities."""

    default_duration_minutes = serializers.IntegerField(
        min_value=1,
        max_value=1440,
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Activity
        fields = (
            "id",
            "name",
            "category",
            "description",
            "is_system_default",
            "default_duration_minutes",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "is_system_default", "created_at", "updated_at")

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Activity name cannot be blank.")
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user and user.is_authenticated:
            qs = Activity.objects.filter(user=user, name__iexact=cleaned)
            if self.instance is not None:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    "You already have a custom activity with this name."
                )
        return cleaned


class ActivityLogSerializer(serializers.ModelSerializer):
    """Serializer for ActivityLog enforcing ownership of linked activity and observation."""

    activity_name = serializers.CharField(source="activity.name", read_only=True)
    activity_category = serializers.CharField(source="activity.category", read_only=True)
    duration_minutes = serializers.IntegerField(min_value=1, max_value=1440)

    class Meta:
        model = ActivityLog
        fields = (
            "id",
            "activity",
            "activity_name",
            "activity_category",
            "observation",
            "performed_date",
            "duration_minutes",
            "intensity",
            "notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "activity_name", "activity_category", "created_at", "updated_at")

    def validate_performed_date(self, value):
        return validate_not_future_date(value, "performed_date")

    def validate_activity(self, activity: Activity) -> Activity:
        user = self.context["request"].user
        if not activity.is_system_default and activity.user_id != user.id:
            raise serializers.ValidationError(
                "You cannot log an activity that belongs to another user."
            )
        return activity

    def validate_observation(self, observation):
        if observation is None:
            return None
        user = self.context["request"].user
        if observation.user_id != user.id:
            raise serializers.ValidationError(
                "You cannot link an observation that does not belong to you."
            )
        return observation
