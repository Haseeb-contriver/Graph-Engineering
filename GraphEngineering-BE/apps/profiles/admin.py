"""Admin registrations for profiles models."""
from django.contrib import admin

from .models import DailyRoutine, UserStressor, WellnessProfile


@admin.register(WellnessProfile)
class WellnessProfileAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "display_name", "timezone", "onboarding_completed")
    list_filter = ("onboarding_completed", "notifications_enabled")


@admin.register(DailyRoutine)
class DailyRoutineAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "wake_time", "sleep_time", "target_sleep_hours")


@admin.register(UserStressor)
class UserStressorAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "name", "category", "severity", "is_active")
    list_filter = ("category", "is_active")
