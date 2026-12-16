"""Admin registrations for goal models."""
from django.contrib import admin

from .models import Goal, GoalProgressLog


@admin.register(Goal)
class GoalAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "title", "category", "status", "current_value", "target_value")
    list_filter = ("status", "category")


@admin.register(GoalProgressLog)
class GoalProgressLogAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "goal", "logged_date", "value")
    list_filter = ("logged_date",)
