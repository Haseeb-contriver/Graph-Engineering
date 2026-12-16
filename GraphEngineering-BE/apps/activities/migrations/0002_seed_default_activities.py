"""Seed system default wellness activities."""
from django.db import migrations

DEFAULT_ACTIVITIES = [
    {
        "name": "Morning Walk",
        "category": "movement",
        "description": "Gentle outdoor or indoor walk to support energy and transition into the day.",
        "default_duration_minutes": 20,
    },
    {
        "name": "Deep Breathing",
        "category": "mindfulness",
        "description": "Slow paced breathing exercise (e.g., box breathing or 4-7-8) to calm tension.",
        "default_duration_minutes": 10,
    },
    {
        "name": "Mindful Meditation",
        "category": "mindfulness",
        "description": "Guided or unguided quiet mindfulness practice.",
        "default_duration_minutes": 15,
    },
    {
        "name": "Gentle Stretching",
        "category": "movement",
        "description": "Light stretching or restorative yoga to release physical stiffness.",
        "default_duration_minutes": 15,
    },
    {
        "name": "Gratitude Journaling",
        "category": "self_care",
        "description": "Writing down moments of appreciation or grounding reflections.",
        "default_duration_minutes": 10,
    },
    {
        "name": "Time Outdoors",
        "category": "outdoors",
        "description": "Spending unhurried time in daylight or green space.",
        "default_duration_minutes": 30,
    },
    {
        "name": "Screen-Free Wind Down",
        "category": "rest",
        "description": "Stepping away from screens before bedtime to support sleep readiness.",
        "default_duration_minutes": 30,
    },
    {
        "name": "Social Check-In",
        "category": "social",
        "description": "Meaningful call, message, or time spent with a trusted friend or family member.",
        "default_duration_minutes": 20,
    },
    {
        "name": "Creative Expression",
        "category": "creative",
        "description": "Reading, drawing, playing music, or engaging in a relaxing hobby.",
        "default_duration_minutes": 25,
    },
    {
        "name": "Hydration & Balanced Meal",
        "category": "nutrition",
        "description": "Taking time for water and a nourishing, unhurried meal.",
        "default_duration_minutes": 25,
    },
]


def seed_default_activities(apps, schema_editor) -> None:
    Activity = apps.get_model("activities", "Activity")
    for item in DEFAULT_ACTIVITIES:
        Activity.objects.get_or_create(
            name=item["name"],
            is_system_default=True,
            defaults={
                "user": None,
                "category": item["category"],
                "description": item["description"],
                "default_duration_minutes": item["default_duration_minutes"],
            },
        )


def unseed_default_activities(apps, schema_editor) -> None:
    Activity = apps.get_model("activities", "Activity")
    Activity.objects.filter(
        is_system_default=True,
        name__in=[item["name"] for item in DEFAULT_ACTIVITIES],
    ).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("activities", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_default_activities, unseed_default_activities),
    ]
