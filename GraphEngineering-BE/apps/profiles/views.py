"""API views for user wellness profiles, routines, stressors, and onboarding."""
from drf_spectacular.utils import extend_schema, extend_schema_view, inline_serializer
from rest_framework import serializers, status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import IsOwner

from .models import DailyRoutine, UserStressor, WellnessProfile
from .serializers import (
    DailyRoutineSerializer,
    OnboardingSerializer,
    UserStressorSerializer,
    WellnessProfileSerializer,
)


def _get_or_create_profile(user) -> WellnessProfile:
    profile, _ = WellnessProfile.objects.get_or_create(
        user=user,
        defaults={"display_name": user.full_name},
    )
    return profile


class ProfileView(APIView):
    """Retrieve or update the authenticated user's wellness profile."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Profile"],
        summary="Get wellness profile",
        responses={200: WellnessProfileSerializer},
    )
    def get(self, request):
        profile = _get_or_create_profile(request.user)
        return Response(WellnessProfileSerializer(profile).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Profile"],
        summary="Replace wellness profile",
        request=WellnessProfileSerializer,
        responses={200: WellnessProfileSerializer},
    )
    def put(self, request):
        profile = _get_or_create_profile(request.user)
        serializer = WellnessProfileSerializer(profile, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Profile"],
        summary="Update wellness profile",
        request=WellnessProfileSerializer,
        responses={200: WellnessProfileSerializer},
    )
    def patch(self, request):
        profile = _get_or_create_profile(request.user)
        serializer = WellnessProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class DailyRoutineView(APIView):
    """Retrieve or update the authenticated user's daily routine."""

    permission_classes = [IsAuthenticated]

    def _get_or_create_routine(self, user) -> DailyRoutine:
        routine, _ = DailyRoutine.objects.get_or_create(user=user)
        return routine

    @extend_schema(
        tags=["Profile"],
        summary="Get daily routine",
        responses={200: DailyRoutineSerializer},
    )
    def get(self, request):
        routine = self._get_or_create_routine(request.user)
        return Response(DailyRoutineSerializer(routine).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Profile"],
        summary="Replace daily routine",
        request=DailyRoutineSerializer,
        responses={200: DailyRoutineSerializer},
    )
    def put(self, request):
        routine = self._get_or_create_routine(request.user)
        serializer = DailyRoutineSerializer(routine, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Profile"],
        summary="Update daily routine",
        request=DailyRoutineSerializer,
        responses={200: DailyRoutineSerializer},
    )
    def patch(self, request):
        routine = self._get_or_create_routine(request.user)
        serializer = DailyRoutineSerializer(routine, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


@extend_schema_view(
    list=extend_schema(tags=["Profile"], summary="List user stressors"),
    create=extend_schema(tags=["Profile"], summary="Create user stressor"),
    retrieve=extend_schema(tags=["Profile"], summary="Retrieve user stressor"),
    update=extend_schema(tags=["Profile"], summary="Replace user stressor"),
    partial_update=extend_schema(tags=["Profile"], summary="Update user stressor"),
    destroy=extend_schema(tags=["Profile"], summary="Delete user stressor"),
)
class UserStressorViewSet(viewsets.ModelViewSet):
    """CRUD viewset for user baseline stressors strictly isolated to request.user."""

    serializer_class = UserStressorSerializer
    permission_classes = [IsAuthenticated, IsOwner]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return UserStressor.objects.none()
        return UserStressor.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class OnboardingView(APIView):
    """Inspect onboarding state and submit onboarding configuration."""

    permission_classes = [IsAuthenticated]

    def _build_state_payload(self, profile: WellnessProfile) -> dict:
        return {
            "onboarding_completed": profile.onboarding_completed,
            "onboarding_completed_at": profile.onboarding_completed_at,
            "profile": WellnessProfileSerializer(profile).data,
        }

    @extend_schema(
        tags=["Onboarding"],
        summary="Get onboarding status and current baseline data",
        responses={
            200: inline_serializer(
                name="OnboardingStateResponse",
                fields={
                    "onboarding_completed": serializers.BooleanField(),
                    "onboarding_completed_at": serializers.DateTimeField(allow_null=True),
                    "profile": WellnessProfileSerializer(),
                },
            )
        },
    )
    def get(self, request):
        profile = _get_or_create_profile(request.user)
        return Response(self._build_state_payload(profile), status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Onboarding"],
        summary="Submit onboarding setup",
        request=OnboardingSerializer,
        responses={
            200: inline_serializer(
                name="OnboardingSubmitResponse",
                fields={
                    "onboarding_completed": serializers.BooleanField(),
                    "onboarding_completed_at": serializers.DateTimeField(allow_null=True),
                    "profile": WellnessProfileSerializer(),
                },
            )
        },
    )
    def post(self, request):
        serializer = OnboardingSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()
        return Response(self._build_state_payload(profile), status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Onboarding"],
        summary="Update onboarding setup",
        request=OnboardingSerializer,
        responses={
            200: inline_serializer(
                name="OnboardingPutResponse",
                fields={
                    "onboarding_completed": serializers.BooleanField(),
                    "onboarding_completed_at": serializers.DateTimeField(allow_null=True),
                    "profile": WellnessProfileSerializer(),
                },
            )
        },
    )
    def put(self, request):
        return self.post(request)
