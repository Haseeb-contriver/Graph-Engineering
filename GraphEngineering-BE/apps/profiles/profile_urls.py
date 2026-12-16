"""URL routes for /api/v1/profile/."""
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import DailyRoutineView, ProfileView, UserStressorViewSet

router = DefaultRouter()
router.register("stressors", UserStressorViewSet, basename="user-stressor")

urlpatterns = [
    path("", ProfileView.as_view(), name="profile-detail"),
    path("routine/", DailyRoutineView.as_view(), name="profile-routine"),
    path("", include(router.urls)),
]
