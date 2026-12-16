"""Object-level DRF permissions for Care Circle memberships."""
from rest_framework import permissions

from .models import CareCircleMembership


class IsMembershipParticipant(permissions.BasePermission):
    """Allow access only to the owner or invited supporter of a Care Circle membership."""

    def has_object_permission(self, request, view, obj: CareCircleMembership) -> bool:
        user = getattr(request, "user", None)
        if not (user and user.is_authenticated):
            return False
        return obj.owner_id == user.id or obj.supporter_id == user.id
