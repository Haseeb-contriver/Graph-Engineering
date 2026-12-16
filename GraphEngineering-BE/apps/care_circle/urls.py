"""URL routes for /api/v1/care-circle/."""
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import CareCircleMembershipViewSet

router = DefaultRouter()
router.register("", CareCircleMembershipViewSet, basename="care-circle")

urlpatterns = [
    path("", include(router.urls)),
]
