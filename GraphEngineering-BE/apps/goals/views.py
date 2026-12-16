"""API views for user-isolated wellness goals and progress logs."""
from decimal import Decimal

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import IsOwner

from .models import Goal, GoalProgressLog, GoalStatus
from .serializers import GoalProgressLogSerializer, GoalSerializer, GoalTransitionSerializer


@extend_schema_view(
    list=extend_schema(
        tags=["Goals"],
        summary="List user goals",
        parameters=[
            OpenApiParameter(name="status", type=str),
            OpenApiParameter(name="category", type=str),
            OpenApiParameter(name="search", type=str),
        ],
    ),
    create=extend_schema(tags=["Goals"], summary="Create goal"),
    retrieve=extend_schema(tags=["Goals"], summary="Retrieve goal"),
    update=extend_schema(tags=["Goals"], summary="Replace goal"),
    partial_update=extend_schema(tags=["Goals"], summary="Update goal"),
    destroy=extend_schema(tags=["Goals"], summary="Delete goal"),
)
class GoalViewSet(viewsets.ModelViewSet):
    """CRUD viewset for personal goals strictly isolated to request.user."""

    serializer_class = GoalSerializer
    permission_classes = [IsAuthenticated, IsOwner]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Goal.objects.none()
        qs = Goal.objects.filter(user=self.request.user)
        params = self.request.query_params

        status_filter = params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)

        category = params.get("category")
        if category:
            qs = qs.filter(category=category)

        search = params.get("search")
        if search:
            cleaned = search.strip()
            qs = qs.filter(Q(title__icontains=cleaned) | Q(description__icontains=cleaned))

        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @extend_schema(
        tags=["Goals"],
        summary="Transition goal status",
        request=GoalTransitionSerializer,
        responses={200: GoalSerializer},
    )
    @action(detail=True, methods=["post"], url_path="transition")
    def transition(self, request, pk=None):
        """Explicitly transition a goal's lifecycle status."""
        goal = self.get_object()
        serializer = GoalTransitionSerializer(data=request.data, context={"goal": goal})
        serializer.is_valid(raise_exception=True)
        updated_goal = serializer.save()
        return Response(GoalSerializer(updated_goal).data, status=status.HTTP_200_OK)


class GoalProgressListCreateView(APIView):
    """List or log progress entries against an owned Goal."""

    permission_classes = [IsAuthenticated]

    def _get_owned_goal(self, request, goal_id) -> Goal:
        return get_object_or_404(Goal, pk=goal_id, user=request.user)

    @extend_schema(
        tags=["Goals"],
        summary="List progress logs for a goal",
        responses={200: GoalProgressLogSerializer(many=True)},
    )
    def get(self, request, goal_id):
        goal = self._get_owned_goal(request, goal_id)
        logs = GoalProgressLog.objects.filter(goal=goal, user=request.user)
        return Response(GoalProgressLogSerializer(logs, many=True).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Goals"],
        summary="Log progress toward a goal",
        request=GoalProgressLogSerializer,
        responses={201: GoalProgressLogSerializer},
    )
    @transaction.atomic
    def post(self, request, goal_id):
        goal = get_object_or_404(
            Goal.objects.select_for_update(),
            pk=goal_id,
            user=request.user,
        )
        if goal.status == GoalStatus.ARCHIVED:
            raise ValidationError({"goal": "Cannot log progress on an archived goal."})

        serializer = GoalProgressLogSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        log = serializer.save(user=request.user, goal=goal)

        goal.current_value = goal.current_value + log.value
        goal.save(update_fields=["current_value", "updated_at"])

        return Response(GoalProgressLogSerializer(log).data, status=status.HTTP_201_CREATED)


class GoalProgressDeleteView(APIView):
    """Delete a progress log entry and revert its increment from the owned Goal."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Goals"],
        summary="Delete goal progress log",
        responses={204: None},
    )
    @transaction.atomic
    def delete(self, request, goal_id, log_id):
        goal = get_object_or_404(
            Goal.objects.select_for_update(),
            pk=goal_id,
            user=request.user,
        )
        log = get_object_or_404(GoalProgressLog, pk=log_id, goal=goal, user=request.user)
        goal.current_value = max(Decimal("0.00"), goal.current_value - log.value)
        goal.save(update_fields=["current_value", "updated_at"])
        log.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
