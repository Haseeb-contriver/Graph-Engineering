"""Admin registrations for observation models."""
from django.contrib import admin

from .models import EnergyRecord, MoodRecord, Observation, SleepRecord, StressRecord


@admin.register(Observation)
class ObservationAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "observed_date", "fatigue_level", "created_at")
    list_filter = ("observed_date",)


admin.site.register(MoodRecord)
admin.site.register(StressRecord)
admin.site.register(EnergyRecord)
admin.site.register(SleepRecord)
