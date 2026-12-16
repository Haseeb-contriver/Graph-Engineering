"""API viewsets for activities and user-isolated activity logs."""
from django.db.models import Q
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import permissions, viewsets
from rest_framework.permissions import IsAuthenticated

from apps.core.permissions import IsOwner
from apps.core.utils import (
    filter_by_date_range,
    parse_bool_param,
    parse_iso_date_param,
    parse_uuid_param,
)

from .models import Activity, ActivityLog
from .serializers import ActivityLogSerializer, ActivitySerializer


class IsCustomActivityOwnerOrReadOnlySystem(permissions.BasePermission):
    """Allow reading system defaults/own activities; only allow mutating own custom activities."""

    def has_object_permission(self, request, view, obj: Activity) -> bool:
        user = getattr(request, "user", None)
        if not (user and user.is_authenticated):
            return False
        if request.method in permissions.SAFE_METHODS:
            return obj.is_system_default or obj.user_id == user.id
        return (not obj.is_system_default) and obj.user_id == user.id


@extend_schema_view(
    list=extend_schema(
        tags=["Activities"],
        summary="List available activities (system defaults + user custom)",
        parameters=[
            OpenApiParameter(name="category", type=str),
            OpenApiParameter(name="is_system_default", type=bool),
            OpenApiParameter(name="search", type=str),
        ],
    ),
    create=extend_schema(tags=["Activities"], summary="Create custom activity"),
    retrieve=extend_schema(tags=["Activities"], summary="Retrieve activity"),
    update=extend_schema(tags=["Activities"], summary="Replace custom activity"),
    partial_update=extend_schema(tags=["Activities"], summary="Update custom activity"),
    destroy=extend_schema(tags=["Activities"], summary="Delete custom activity"),
)
class ActivityViewSet(viewsets.ModelViewSet):
    """Catalog of system default activities and user-custom activities."""

    serializer_class = ActivitySerializer
    permission_classes = [IsAuthenticated, IsCustomActivityOwnerOrReadOnlySystem]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Activity.objects.none()
        qs = Activity.objects.filter(Q(is_system_default=True) | Q(user=self.request.user))
        params = self.request.query_params

        category = params.get("category")
        if category:
            qs = qs.filter(category=category)

        is_default = parse_bool_param(params.get("is_system_default"), "is_system_default")
        if is_default is not None:
            qs = qs.filter(is_system_default=is_default)

        search = params.get("search")
        if search:
            term = search.strip()
            qs = qs.filter(Q(name__icontains=term) | Q(description__icontains=term))

        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user, is_system_default=False)


@extend_schema_view(
    list=extend_schema(
        tags=["Activities"],
        summary="List user activity logs",
        parameters=[
            OpenApiParameter(name="performed_date", type=str),
            OpenApiParameter(name="start_date", type=str),
            OpenApiParameter(name="end_date", type=str),
            OpenApiParameter(name="activity", type=str),
            OpenApiParameter(name="observation", type=str),
        ],
    ),
    create=extend_schema(tags=["Activities"], summary="Create activity log"),
    retrieve=extend_schema(tags=["Activities"], summary="Retrieve activity log"),
    update=extend_schema(tags=["Activities"], summary="Replace activity log"),
    partial_update=extend_schema(tags=["Activities"], summary="Update activity log"),
    destroy=extend_schema(tags=["Activities"], summary="Delete activity log"),
)
class ActivityLogViewSet(viewsets.ModelViewSet):
    """CRUD viewset for user activity logs strictly isolated to request.user."""

    serializer_class = ActivityLogSerializer
    permission_classes = [IsAuthenticated, IsOwner]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ActivityLog.objects.none()
        qs = ActivityLog.objects.select_related("activity", "observation").filter(
            user=self.request.user
        )
        params = self.request.query_params

        exact_date = parse_iso_date_param(params.get("performed_date"), "performed_date")
        if exact_date is not None:
            qs = qs.filter(performed_date=exact_date)

        qs = filter_by_date_range(
            qs,
            "performed_date",
            params.get("start_date"),
            params.get("end_date"),
        )

        activity_id = parse_uuid_param(params.get("activity"), "activity")
        if activity_id is not None:
            qs = qs.filter(activity_id=activity_id)

        observation_id = parse_uuid_param(params.get("observation"), "observation")
        if observation_id is not None:
            qs = qs.filter(observation_id=observation_id)

        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
