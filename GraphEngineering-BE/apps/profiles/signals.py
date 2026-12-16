"""Signal handlers for automatic WellnessProfile creation."""
from django.conf import settings
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import WellnessProfile


@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def create_wellness_profile_for_new_user(sender, instance, created: bool, **kwargs) -> None:
    """Ensure every newly created user starts with a WellnessProfile."""
    if created:
        WellnessProfile.objects.get_or_create(
            user=instance,
            defaults={"display_name": instance.full_name},
        )
