"""API viewset for Care Circle lifecycle, permissions, and shared summary views."""
from django.db.models import Q
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from . import services
from .models import CareCircleMembership, CareCirclePermission
from .permissions import IsMembershipParticipant
from .serializers import (
    CareCircleInviteSerializer,
    CareCircleMembershipSerializer,
    CareCirclePermissionSerializer,
    SharedSummaryResponseSerializer,
)


@extend_schema_view(
    list=extend_schema(
        tags=["Care Circle"],
        summary="List Care Circle memberships (owned and invited)",
        parameters=[
            OpenApiParameter(name="role", type=str, description="Filter by 'owner' or 'supporter'"),
            OpenApiParameter(name="status", type=str, description="Filter by membership status"),
        ],
    ),
    retrieve=extend_schema(tags=["Care Circle"], summary="Retrieve Care Circle membership"),
)
class CareCircleMembershipViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Care Circle lifecycle and permission-enforced sharing endpoints."""

    serializer_class = CareCircleMembershipSerializer
    permission_classes = [IsAuthenticated, IsMembershipParticipant]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return CareCircleMembership.objects.none()
        user = self.request.user
        qs = CareCircleMembership.objects.select_related(
            "owner",
            "supporter",
            "permissions",
        ).filter(Q(owner=user) | Q(supporter=user))

        params = self.request.query_params
        role = params.get("role")
        if role:
            if role == "owner":
                qs = qs.filter(owner=user)
            elif role == "supporter":
                qs = qs.filter(supporter=user)
            else:
                raise ValidationError(
                    {"role": "Invalid role filter. Expected 'owner' or 'supporter'."}
                )

        status_filter = params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)

        return qs

    @extend_schema(
        tags=["Care Circle"],
        summary="Invite a supporter to Care Circle",
        request=CareCircleInviteSerializer,
        responses={201: CareCircleMembershipSerializer},
    )
    @action(detail=False, methods=["post"], url_path="invite")
    def invite(self, request):
        serializer = CareCircleInviteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        membership = services.create_invitation(
            owner=request.user,
            invited_email=serializer.validated_data["supporter_email"],
            relationship_label=serializer.validated_data.get("relationship_label", ""),
            permissions_data=serializer.validated_data.get("permissions"),
        )
        return Response(
            CareCircleMembershipSerializer(membership, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        tags=["Care Circle"],
        summary="Accept a pending Care Circle invitation",
        request=None,
        responses={200: CareCircleMembershipSerializer},
    )
    @action(detail=True, methods=["post"], url_path="accept")
    def accept(self, request, pk=None):
        membership = self.get_object()
        updated = services.accept_invitation(membership=membership, actor=request.user)
        return Response(
            CareCircleMembershipSerializer(updated, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    @extend_schema(
        tags=["Care Circle"],
        summary="Decline a pending Care Circle invitation",
        request=None,
        responses={200: CareCircleMembershipSerializer},
    )
    @action(detail=True, methods=["post"], url_path="decline")
    def decline(self, request, pk=None):
        membership = self.get_object()
        updated = services.decline_invitation(membership=membership, actor=request.user)
        return Response(
            CareCircleMembershipSerializer(updated, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    @extend_schema(
        tags=["Care Circle"],
        summary="View or update granular sharing permissions (owner-only updates)",
        request=CareCirclePermissionSerializer,
        responses={200: CareCirclePermissionSerializer},
    )
    @action(detail=True, methods=["get", "patch", "put"], url_path="permissions")
    def permissions(self, request, pk=None):
        membership = self.get_object()
        if request.method == "GET":
            perm, _ = CareCirclePermission.objects.get_or_create(membership=membership)
            return Response(
                CareCirclePermissionSerializer(perm).data,
                status=status.HTTP_200_OK,
            )
        serializer = CareCirclePermissionSerializer(
            data=request.data,
            partial=(request.method == "PATCH"),
        )
        serializer.is_valid(raise_exception=True)
        updated_perm = services.update_permissions(
            membership=membership,
            actor=request.user,
            permissions_data=serializer.validated_data,
        )
        return Response(
            CareCirclePermissionSerializer(updated_perm).data,
            status=status.HTTP_200_OK,
        )

    @extend_schema(
        tags=["Care Circle"],
        summary="Revoke Care Circle membership",
        request=None,
        responses={200: CareCircleMembershipSerializer},
    )
    @action(detail=True, methods=["post"], url_path="revoke")
    def revoke(self, request, pk=None):
        membership = self.get_object()
        updated = services.revoke_membership(membership=membership, actor=request.user)
        return Response(
            CareCircleMembershipSerializer(updated, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    @extend_schema(
        tags=["Care Circle"],
        summary="Get permission-enforced shared wellness summary as active supporter",
        parameters=[
            OpenApiParameter(name="start_date", type=str),
            OpenApiParameter(name="end_date", type=str),
        ],
        responses={200: SharedSummaryResponseSerializer},
    )
    @action(detail=True, methods=["get"], url_path="shared-summary")
    def shared_summary(self, request, pk=None):
        membership = self.get_object()
        payload = services.build_shared_summary(
            membership=membership,
            actor=request.user,
            start_date_raw=request.query_params.get("start_date"),
            end_date_raw=request.query_params.get("end_date"),
        )
        return Response(payload, status=status.HTTP_200_OK)
