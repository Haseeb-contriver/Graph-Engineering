"""Serializers for goals, status transitions, and goal progress logs."""
from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.core.utils import validate_not_future_date

from .models import ALLOWED_GOAL_STATUS_TRANSITIONS, Goal, GoalProgressLog, GoalStatus


def _apply_status_transition(goal: Goal, new_status: str) -> None:
    """Validate and apply goal status transition metadata without saving."""
    if new_status not in ALLOWED_GOAL_STATUS_TRANSITIONS.get(goal.status, set()):
        raise serializers.ValidationError(
            {"status": f"Invalid status transition from '{goal.status}' to '{new_status}'."}
        )
    goal.status = new_status
    if new_status == GoalStatus.COMPLETED:
        if goal.completed_at is None:
            goal.completed_at = timezone.now()
    else:
        goal.completed_at = None


class GoalProgressLogSerializer(serializers.ModelSerializer):
    """Serializer for GoalProgressLog entries."""

    value = serializers.DecimalField(
        max_digits=8,
        decimal_places=2,
        min_value=Decimal("0.01"),
    )

    class Meta:
        model = GoalProgressLog
        fields = (
            "id",
            "goal",
            "logged_date",
            "value",
            "notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "goal", "created_at", "updated_at")

    def validate_logged_date(self, value):
        return validate_not_future_date(value, "logged_date")


class GoalSerializer(serializers.ModelSerializer):
    """Serializer for personal wellness goals with validated status transitions."""

    target_value = serializers.DecimalField(
        max_digits=8,
        decimal_places=2,
        min_value=Decimal("0.01"),
        required=False,
        allow_null=True,
    )
    current_value = serializers.DecimalField(
        max_digits=8,
        decimal_places=2,
        min_value=Decimal("0.00"),
        required=False,
    )

    class Meta:
        model = Goal
        fields = (
            "id",
            "title",
            "description",
            "category",
            "status",
            "target_value",
            "current_value",
            "unit",
            "start_date",
            "target_date",
            "completed_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "completed_at", "created_at", "updated_at")

    def validate_title(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Goal title cannot be blank.")
        return cleaned

    def validate(self, attrs):
        start_date = attrs.get("start_date", getattr(self.instance, "start_date", None))
        target_date = attrs.get("target_date", getattr(self.instance, "target_date", None))
        if start_date and target_date and target_date < start_date:
            raise serializers.ValidationError(
                {"target_date": "target_date cannot be earlier than start_date."}
            )
        if self.instance is not None and "status" in attrs:
            new_status = attrs["status"]
            if not self.instance.can_transition_to(new_status):
                raise serializers.ValidationError(
                    {
                        "status": (
                            f"Invalid status transition from '{self.instance.status}' "
                            f"to '{new_status}'."
                        )
                    }
                )
        return attrs

    def create(self, validated_data):
        if validated_data.get("status") == GoalStatus.COMPLETED:
            validated_data["completed_at"] = timezone.now()
        return super().create(validated_data)

    def update(self, instance, validated_data):
        new_status = validated_data.pop("status", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if new_status is not None:
            _apply_status_transition(instance, new_status)
        instance.save()
        return instance


class GoalTransitionSerializer(serializers.Serializer):
    """Input serializer for explicit goal status transition action."""

    status = serializers.ChoiceField(choices=GoalStatus.choices)

    @transaction.atomic
    def save(self, **kwargs) -> Goal:
        goal: Goal = self.context["goal"]
        _apply_status_transition(goal, self.validated_data["status"])
        goal.save(update_fields=["status", "completed_at", "updated_at"])
        return goal
