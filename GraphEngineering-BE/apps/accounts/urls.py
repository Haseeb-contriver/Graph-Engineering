"""URL routes for authentication and account endpoints."""
from django.urls import path

from .views import (
    CurrentUserView,
    DeleteAccountView,
    LoginView,
    LogoutView,
    RefreshTokenView,
    RegisterView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("refresh/", RefreshTokenView.as_view(), name="auth-refresh"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("me/", CurrentUserView.as_view(), name="auth-me"),
    path("account/", DeleteAccountView.as_view(), name="auth-account-delete"),
]
