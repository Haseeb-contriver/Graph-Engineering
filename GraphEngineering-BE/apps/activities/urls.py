"""URL routes for /api/v1/activities/ and /api/v1/activities/logs/."""
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import ActivityLogViewSet, ActivityViewSet

logs_router = DefaultRouter()
logs_router.register("", ActivityLogViewSet, basename="activity-log")

activity_router = DefaultRouter()
activity_router.register("", ActivityViewSet, basename="activity")

urlpatterns = [
    path("logs/", include(logs_router.urls)),
    path("", include(activity_router.urls)),
]
