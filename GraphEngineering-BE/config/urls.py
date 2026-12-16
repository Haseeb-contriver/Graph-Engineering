"""Root URL configuration for the Mental Wellness Platform API."""
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.permissions import AllowAny

urlpatterns = [
    path("admin/", admin.site.urls),
    path(
        "api/schema/",
        SpectacularAPIView.as_view(permission_classes=[AllowAny], authentication_classes=[]),
        name="schema",
    ),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(
            url_name="schema",
            permission_classes=[AllowAny],
            authentication_classes=[],
        ),
        name="swagger-ui",
    ),
    path("api/v1/health/", include("apps.core.urls")),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/profile/", include("apps.profiles.profile_urls")),
    path("api/v1/onboarding/", include("apps.profiles.onboarding_urls")),
    path("api/v1/observations/", include("apps.observations.urls")),
    path("api/v1/activities/", include("apps.activities.urls")),
    path("api/v1/goals/", include("apps.goals.urls")),
    path("api/v1/care-circle/", include("apps.care_circle.urls")),
    path("api/v1/notifications/", include("apps.notifications.urls")),
]
