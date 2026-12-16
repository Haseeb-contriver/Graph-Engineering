"""URL routes for /api/v1/onboarding/."""
from django.urls import path

from .views import OnboardingView

urlpatterns = [
    path("", OnboardingView.as_view(), name="onboarding"),
]
