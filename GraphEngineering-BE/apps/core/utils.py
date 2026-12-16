"""Shared query parsing and validation helpers."""
import uuid
from datetime import date, timedelta

from django.db.models import QuerySet
from django.utils import timezone
from rest_framework.exceptions import ValidationError


def parse_uuid_param(raw_value: str | None, param_name: str) -> uuid.UUID | None:
    """Parse an optional UUID query parameter or raise a DRF ValidationError."""
    if raw_value in (None, ""):
        return None
    try:
        return uuid.UUID(raw_value)
    except ValueError as exc:
        raise ValidationError({param_name: "Invalid UUID format."}) from exc


def parse_iso_date_param(raw_value: str | None, param_name: str) -> date | None:
    """Parse an optional YYYY-MM-DD query parameter or raise a DRF ValidationError."""
    if raw_value in (None, ""):
        return None
    try:
        return date.fromisoformat(raw_value)
    except ValueError as exc:
        raise ValidationError({param_name: "Invalid date format. Expected YYYY-MM-DD."}) from exc


def parse_bool_param(raw_value: str | None, param_name: str) -> bool | None:
    """Parse an optional boolean query parameter ('true'/'false') or raise ValidationError."""
    if raw_value in (None, ""):
        return None
    normalized = raw_value.strip().lower()
    if normalized in {"true", "1", "yes"}:
        return True
    if normalized in {"false", "0", "no"}:
        return False
    raise ValidationError({param_name: "Invalid boolean value. Expected 'true' or 'false'."})


def filter_by_date_range(
    queryset: QuerySet,
    field_name: str,
    start_date_raw: str | None,
    end_date_raw: str | None,
) -> QuerySet:
    """Filter a queryset by optional inclusive start_date and end_date ISO strings."""
    start_date = parse_iso_date_param(start_date_raw, "start_date")
    end_date = parse_iso_date_param(end_date_raw, "end_date")
    if start_date and end_date and start_date > end_date:
        raise ValidationError({"start_date": "start_date cannot be after end_date."})
    if start_date:
        queryset = queryset.filter(**{f"{field_name}__gte": start_date})
    if end_date:
        queryset = queryset.filter(**{f"{field_name}__lte": end_date})
    return queryset


def validate_not_future_date(value: date, field_label: str = "date") -> date:
    """Allow dates up to +1 day ahead of UTC for user timezones; reject further future dates."""
    max_allowed = timezone.localdate() + timedelta(days=1)
    if value > max_allowed:
        raise ValidationError(f"{field_label} cannot be in the future.")
    return value
