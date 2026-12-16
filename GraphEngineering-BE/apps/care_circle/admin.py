"""Admin registrations for Care Circle models."""
from django.contrib import admin

from .models import CareCircleMembership, CareCirclePermission


@admin.register(CareCircleMembership)
class CareCircleMembershipAdmin(admin.ModelAdmin):
    list_display = ("id", "owner", "supporter", "invited_email", "status", "created_at")
    list_filter = ("status",)


@admin.register(CareCirclePermission)
class CareCirclePermissionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "membership",
        "allow_mood",
        "allow_stress",
        "allow_energy",
        "allow_sleep",
        "allow_activities",
        "allow_goals",
        "allow_journals",
    )
