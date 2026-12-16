"""API views for user registration, JWT auth lifecycle, current user, and account deletion."""
from django.db import transaction
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .serializers import (
    EmailTokenObtainPairSerializer,
    LogoutSerializer,
    RegisterSerializer,
    UserSerializer,
)


def _delete_user_account(user) -> None:
    """Blacklist all active refresh tokens for a user and delete the user atomically."""
    with transaction.atomic():
        for outstanding in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=outstanding)
        user.delete()


class RegisterView(APIView):
    """Register a new user account and issue an initial JWT token pair."""

    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(
        tags=["Auth"],
        summary="Register new account",
        request=RegisterSerializer,
        responses={
            201: inline_serializer(
                name="RegisterResponse",
                fields={
                    "user": UserSerializer(),
                    "access": serializers.CharField(),
                    "refresh": serializers.CharField(),
                },
            )
        },
    )
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


@extend_schema(tags=["Auth"], summary="Obtain JWT token pair")
class LoginView(TokenObtainPairView):
    """Authenticate with email and password to receive access and refresh tokens."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = EmailTokenObtainPairSerializer


@extend_schema(tags=["Auth"], summary="Refresh JWT access token")
class RefreshTokenView(TokenRefreshView):
    """Rotate refresh token and return a new access token."""

    permission_classes = [AllowAny]
    authentication_classes = []


class LogoutView(APIView):
    """Blacklist the supplied refresh token to invalidate the session."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        tags=["Auth"],
        summary="Log out and blacklist refresh token",
        request=LogoutSerializer,
        responses={
            200: inline_serializer(
                name="LogoutResponse",
                fields={"detail": serializers.CharField()},
            )
        },
    )
    def post(self, request):
        serializer = LogoutSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Successfully logged out."}, status=status.HTTP_200_OK)


class CurrentUserView(APIView):
    """Retrieve, update, or delete the authenticated user's account."""

    permission_classes = [IsAuthenticated]

    @extend_schema(tags=["Auth"], summary="Get current user", responses={200: UserSerializer})
    def get(self, request):
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Auth"],
        summary="Update current user",
        request=UserSerializer,
        responses={200: UserSerializer},
    )
    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    @extend_schema(tags=["Auth"], summary="Delete current user account", responses={204: None})
    def delete(self, request):
        _delete_user_account(request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class DeleteAccountView(APIView):
    """Explicit account deletion control for the authenticated user."""

    permission_classes = [IsAuthenticated]

    @extend_schema(tags=["Auth"], summary="Permanently delete user account", responses={204: None})
    def delete(self, request):
        _delete_user_account(request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)
