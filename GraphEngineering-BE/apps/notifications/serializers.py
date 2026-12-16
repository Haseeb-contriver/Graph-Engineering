"""Serializers for user notifications."""
from django.utils import timezone
from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    """Read and read-status update serializer for Notification."""

    class Meta:
        model = Notification
        fields = (
            "id",
            "notification_type",
            "title",
            "message",
            "related_object_type",
            "related_object_id",
            "is_read",
            "read_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "notification_type",
            "title",
            "message",
            "related_object_type",
            "related_object_id",
            "read_at",
            "created_at",
            "updated_at",
        )

    def update(self, instance: Notification, validated_data):
        is_read = validated_data.get("is_read", instance.is_read)
        if is_read and not instance.is_read:
            instance.is_read = True
            instance.read_at = timezone.now()
            instance.save(update_fields=["is_read", "read_at", "updated_at"])
        elif not is_read and instance.is_read:
            instance.is_read = False
            instance.read_at = None
            instance.save(update_fields=["is_read", "read_at", "updated_at"])
        return instance
