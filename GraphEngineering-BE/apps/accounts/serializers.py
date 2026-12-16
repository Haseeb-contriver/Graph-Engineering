"""Serializers for user registration, JWT authentication, and account management."""
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Public representation of the authenticated user's own account."""

    class Meta:
        model = User
        fields = ("id", "email", "full_name", "date_joined")
        read_only_fields = ("id", "date_joined")

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        queryset = User.objects.filter(email=normalized)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized


class RegisterSerializer(serializers.Serializer):
    """Validate and register a new user account."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True, required=False)
    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default="")

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def validate(self, attrs):
        password = attrs["password"]
        password_confirm = attrs.get("password_confirm")
        if password_confirm is not None and password != password_confirm:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})

        candidate_user = User(email=attrs["email"], full_name=attrs.get("full_name", ""))
        validate_password(password, user=candidate_user)
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop("password_confirm", None)
        return User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            full_name=validated_data.get("full_name", ""),
        )


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    """JWT login serializer normalizing email and returning user summary."""

    def validate(self, attrs):
        username_field = self.username_field
        if username_field in attrs and isinstance(attrs[username_field], str):
            attrs[username_field] = attrs[username_field].strip().lower()
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class LogoutSerializer(serializers.Serializer):
    """Validate and blacklist a user's refresh token upon logout."""

    refresh = serializers.CharField(write_only=True)

    def validate(self, attrs):
        request = self.context["request"]
        raw_token = attrs["refresh"]
        try:
            token = RefreshToken(raw_token)
        except TokenError as exc:
            raise serializers.ValidationError(
                {"refresh": "Invalid or expired refresh token."}
            ) from exc

        if str(token.payload.get("user_id")) != str(request.user.id):
            raise serializers.ValidationError(
                {"refresh": "Token does not belong to the authenticated user."}
            )

        attrs["token"] = token
        return attrs

    def save(self, **kwargs):
        token: RefreshToken = self.validated_data["token"]
        token.blacklist()
