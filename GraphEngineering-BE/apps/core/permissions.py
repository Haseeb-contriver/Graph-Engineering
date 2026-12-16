"""Shared DRF permission classes."""
from rest_framework import permissions


class IsOwner(permissions.BasePermission):
    """Grant object access only when obj.user_id matches the authenticated user."""

    def has_object_permission(self, request, view, obj) -> bool:
        user = getattr(request, "user", None)
        return bool(
            user
            and user.is_authenticated
            and getattr(obj, "user_id", None) == user.id
        )
