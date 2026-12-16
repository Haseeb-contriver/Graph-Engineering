"""App configuration for accounts and authentication."""
from django.apps import AppConfig


class AccountsConfig(AppConfig):
    """Accounts app owning custom User model and JWT authentication."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.accounts"
