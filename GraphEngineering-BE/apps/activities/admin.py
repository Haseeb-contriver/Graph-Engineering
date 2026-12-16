"""Admin registrations for activity models."""
from django.contrib import admin

from .models import Activity, ActivityLog


@admin.register(Activity)
class ActivityAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "category", "is_system_default", "user")
    list_filter = ("is_system_default", "category")


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "activity", "performed_date", "duration_minutes", "intensity")
    list_filter = ("performed_date", "intensity")
