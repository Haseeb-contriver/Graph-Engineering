"""URL routes for /api/v1/goals/."""
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import GoalProgressDeleteView, GoalProgressListCreateView, GoalViewSet

router = DefaultRouter()
router.register("", GoalViewSet, basename="goal")

urlpatterns = [
    path(
        "<uuid:goal_id>/progress/",
        GoalProgressListCreateView.as_view(),
        name="goal-progress-list-create",
    ),
    path(
        "<uuid:goal_id>/progress/<uuid:log_id>/",
        GoalProgressDeleteView.as_view(),
        name="goal-progress-delete",
    ),
    path("", include(router.urls)),
]
