"""API viewset for user-isolated daily observations."""
from django.db.models import Q
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.core.permissions import IsOwner
from apps.core.utils import filter_by_date_range, parse_bool_param, parse_iso_date_param

from .models import Observation
from .serializers import ObservationSerializer


@extend_schema_view(
    list=extend_schema(
        tags=["Observations"],
        summary="List user observations",
        parameters=[
            OpenApiParameter(name="observed_date", type=str, description="Exact date YYYY-MM-DD"),
            OpenApiParameter(name="start_date", type=str, description="Inclusive start YYYY-MM-DD"),
            OpenApiParameter(name="end_date", type=str, description="Inclusive end YYYY-MM-DD"),
            OpenApiParameter(name="has_journal", type=bool, description="Filter journal presence"),
        ],
    ),
    create=extend_schema(tags=["Observations"], summary="Create daily observation"),
    retrieve=extend_schema(tags=["Observations"], summary="Retrieve daily observation"),
    update=extend_schema(tags=["Observations"], summary="Replace daily observation"),
    partial_update=extend_schema(tags=["Observations"], summary="Update daily observation"),
    destroy=extend_schema(tags=["Observations"], summary="Delete daily observation"),
)
class ObservationViewSet(viewsets.ModelViewSet):
    """CRUD viewset for daily observations strictly scoped to request.user."""

    serializer_class = ObservationSerializer
    permission_classes = [IsAuthenticated, IsOwner]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Observation.objects.none()
        qs = Observation.objects.select_related(
            "mood_record",
            "stress_record",
            "energy_record",
            "sleep_record",
        ).filter(user=self.request.user)

        params = self.request.query_params
        exact_date = parse_iso_date_param(params.get("observed_date"), "observed_date")
        if exact_date is not None:
            qs = qs.filter(observed_date=exact_date)

        qs = filter_by_date_range(
            qs,
            "observed_date",
            params.get("start_date"),
            params.get("end_date"),
        )

        has_journal = parse_bool_param(params.get("has_journal"), "has_journal")
        if has_journal is True:
            qs = qs.exclude(journal_text="")
        elif has_journal is False:
            qs = qs.filter(Q(journal_text=""))

        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
