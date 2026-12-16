"""URL routes for /api/v1/observations/."""
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import ObservationViewSet

router = DefaultRouter()
router.register("", ObservationViewSet, basename="observation")

urlpatterns = [
    path("", include(router.urls)),
]
