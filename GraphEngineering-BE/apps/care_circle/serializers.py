"""Serializers for Care Circle memberships, granular permissions, and shared summaries."""
from rest_framework import serializers

from .models import CareCircleMembership, CareCirclePermission


class CareCirclePermissionSerializer(serializers.ModelSerializer):
    """Granular Care Circle sharing flags (all default to False)."""

    class Meta:
        model = CareCirclePermission
        fields = (
            "allow_mood",
            "allow_stress",
            "allow_energy",
            "allow_sleep",
            "allow_activities",
            "allow_goals",
            "allow_journals",
            "updated_at",
        )
        read_only_fields = ("updated_at",)


class CareCircleInviteSerializer(serializers.Serializer):
    """Input schema for inviting a supporter to a Care Circle."""

    supporter_email = serializers.EmailField()
    relationship_label = serializers.CharField(
        max_length=80,
        required=False,
        allow_blank=True,
        default="",
    )
    permissions = CareCirclePermissionSerializer(required=False)


class CareCircleMembershipSerializer(serializers.ModelSerializer):
    """Read serializer for Care Circle membership and its attached permission flags."""

    permissions = CareCirclePermissionSerializer(read_only=True)
    owner_id = serializers.UUIDField(source="owner.id", read_only=True)
    supporter_id = serializers.UUIDField(source="supporter.id", read_only=True, allow_null=True)
    viewer_role = serializers.SerializerMethodField()

    class Meta:
        model = CareCircleMembership
        fields = (
            "id",
            "owner_id",
            "supporter_id",
            "invited_email",
            "relationship_label",
            "status",
            "viewer_role",
            "permissions",
            "responded_at",
            "revoked_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_viewer_role(self, obj: CareCircleMembership) -> str:
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user and obj.owner_id == user.id:
            return "owner"
        return "supporter"


class SharedSummaryResponseSerializer(serializers.Serializer):
    """OpenAPI schema representation of the permission-enforced shared summary."""

    membership_id = serializers.UUIDField()
    status = serializers.CharField()
    owner_display_name = serializers.CharField()
    relationship_label = serializers.CharField()
    permissions = CareCirclePermissionSerializer()
    observations = serializers.ListField(child=serializers.DictField(), allow_null=True)
    activities = serializers.ListField(child=serializers.DictField(), allow_null=True)
    goals = serializers.ListField(child=serializers.DictField(), allow_null=True)
