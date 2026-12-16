"""Test Django settings."""
from .base import *  # noqa: F401, F403

DEBUG = False
SECRET_KEY = "test-only-secret-key-not-used-in-production"

DATABASES["default"]["CONN_MAX_AGE"] = 0  # noqa: F405

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]

EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
