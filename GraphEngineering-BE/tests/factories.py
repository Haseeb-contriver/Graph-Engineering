"""Factory Boy model factories for Phase 2 backend tests."""
from datetime import date
from decimal import Decimal

import factory
from django.contrib.auth import get_user_model

from apps.activities.models import Activity, ActivityCategory, ActivityLog, IntensityLevel
from apps.care_circle.models import CareCircleMembership, CareCirclePermission, MembershipStatus
from apps.goals.models import Goal, GoalCategory, GoalProgressLog, GoalStatus
from apps.notifications.models import Notification, NotificationType
from apps.observations.models import (
    EnergyRecord,
    MoodRecord,
    Observation,
    SleepRecord,
    StressRecord,
)
from apps.profiles.models import StressorCategory, UserStressor

User = get_user_model()


class UserFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = User

    email = factory.Sequence(lambda n: f"user{n}@example.com")
    full_name = factory.Faker("name")

    @classmethod
    def _create(cls, model_class, *args, **kwargs):
        password = kwargs.pop("password", "StrongPass123!")
        return model_class.objects.create_user(password=password, **kwargs)


class UserStressorFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = UserStressor

    user = factory.SubFactory(UserFactory)
    name = factory.Sequence(lambda n: f"Stressor {n}")
    category = StressorCategory.WORK
    severity = 3


class ObservationFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Observation

    user = factory.SubFactory(UserFactory)
    observed_date = factory.LazyFunction(date.today)
    journal_text = "Steady reflection today."
    fatigue_level = 4


class MoodRecordFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = MoodRecord

    observation = factory.SubFactory(ObservationFactory)
    user = factory.LazyAttribute(lambda o: o.observation.user)
    rating = 7
    label = "calm"


class StressRecordFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = StressRecord

    observation = factory.SubFactory(ObservationFactory)
    user = factory.LazyAttribute(lambda o: o.observation.user)
    rating = 4
    triggers = "workload"


class EnergyRecordFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = EnergyRecord

    observation = factory.SubFactory(ObservationFactory)
    user = factory.LazyAttribute(lambda o: o.observation.user)
    rating = 6


class SleepRecordFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = SleepRecord

    observation = factory.SubFactory(ObservationFactory)
    user = factory.LazyAttribute(lambda o: o.observation.user)
    duration_hours = Decimal("7.50")
    quality_rating = 8


class ActivityFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Activity

    user = factory.SubFactory(UserFactory)
    name = factory.Sequence(lambda n: f"Custom Activity {n}")
    category = ActivityCategory.MOVEMENT
    is_system_default = False
    default_duration_minutes = 20


class ActivityLogFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = ActivityLog

    user = factory.SubFactory(UserFactory)
    activity = factory.SubFactory(ActivityFactory, user=factory.SelfAttribute("..user"))
    performed_date = factory.LazyFunction(date.today)
    duration_minutes = 25
    intensity = IntensityLevel.MODERATE


class GoalFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Goal

    user = factory.SubFactory(UserFactory)
    title = factory.Sequence(lambda n: f"Wellness Goal {n}")
    category = GoalCategory.MINDFULNESS
    status = GoalStatus.ACTIVE
    target_value = Decimal("100.00")
    current_value = Decimal("0.00")
    unit = "minutes"


class GoalProgressLogFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = GoalProgressLog

    goal = factory.SubFactory(GoalFactory)
    user = factory.LazyAttribute(lambda o: o.goal.user)
    logged_date = factory.LazyFunction(date.today)
    value = Decimal("15.00")


class CareCircleMembershipFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = CareCircleMembership

    owner = factory.SubFactory(UserFactory)
    supporter = factory.SubFactory(UserFactory)
    invited_email = factory.LazyAttribute(lambda o: o.supporter.email)
    relationship_label = "Trusted Friend"
    status = MembershipStatus.PENDING

    @factory.post_generation
    def with_permissions(self, create, extracted, **kwargs):
        if not create:
            return
        perm_kwargs = extracted if isinstance(extracted, dict) else {}
        CareCirclePermission.objects.get_or_create(membership=self, defaults=perm_kwargs)


class NotificationFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Notification

    user = factory.SubFactory(UserFactory)
    notification_type = NotificationType.WELLNESS_REMINDER
    title = "Daily check-in"
    message = "Take a brief moment to check in with yourself today."
