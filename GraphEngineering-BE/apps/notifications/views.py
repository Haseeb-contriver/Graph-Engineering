"""API viewset for user-isolated notifications and read controls."""
from django.utils import timezone
from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
    inline_serializer,
)
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.core.permissions import IsOwner
from apps.core.utils import parse_bool_param

from .models import Notification
from .serializers import NotificationSerializer


@extend_schema_view(
    list=extend_schema(
        tags=["Notifications"],
        summary="List user notifications",
        parameters=[
            OpenApiParameter(name="is_read", type=bool),
            OpenApiParameter(name="notification_type", type=str),
        ],
    ),
    retrieve=extend_schema(tags=["Notifications"], summary="Retrieve notification"),
    partial_update=extend_schema(tags=["Notifications"], summary="Update notification read state"),
)
class NotificationViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """List and mark-read viewset for notifications strictly isolated to request.user."""

    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated, IsOwner]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Notification.objects.none()
        qs = Notification.objects.filter(user=self.request.user)
        params = self.request.query_params

        is_read = parse_bool_param(params.get("is_read"), "is_read")
        if is_read is not None:
            qs = qs.filter(is_read=is_read)

        notification_type = params.get("notification_type")
        if notification_type:
            qs = qs.filter(notification_type=notification_type)

        return qs

    @extend_schema(
        tags=["Notifications"],
        summary="Mark single notification as read",
        request=None,
        responses={200: NotificationSerializer},
    )
    @action(detail=True, methods=["post"], url_path="mark-read")
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.mark_read()
        return Response(NotificationSerializer(notification).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Notifications"],
        summary="Mark all unread notifications as read",
        request=None,
        responses={
            200: inline_serializer(
                name="MarkAllReadResponse",
                fields={"marked_read_count": serializers.IntegerField()},
            )
        },
    )
    @action(detail=False, methods=["post"], url_path="mark-all-read")
    def mark_all_read(self, request):
        now = timezone.now()
        updated = Notification.objects.filter(user=request.user, is_read=False).update(
            is_read=True,
            read_at=now,
            updated_at=now,
        )
        return Response({"marked_read_count": updated}, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Notifications"],
        summary="Get unread notification count",
        responses={
            200: inline_serializer(
                name="UnreadCountResponse",
                fields={"unread_count": serializers.IntegerField()},
            )
        },
    )
    @action(detail=False, methods=["get"], url_path="unread-count")
    def unread_count(self, request):
        count = Notification.objects.filter(user=request.user, is_read=False).count()
        return Response({"unread_count": count}, status=status.HTTP_200_OK)
