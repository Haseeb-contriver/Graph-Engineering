"""Models for Care Circle supporter memberships and granular privacy permissions."""
from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.core.models import TimeStampedUUIDModel


class MembershipStatus(models.TextChoices):
    """Lifecycle states for a Care Circle membership."""

    PENDING = "pending", "Pending"
    ACTIVE = "active", "Active"
    DECLINED = "declined", "Declined"
    REVOKED = "revoked", "Revoked"


class CareCircleMembership(TimeStampedUUIDModel):
    """Invitation and sharing link between a data owner and a trusted supporter."""

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="care_circle_memberships_owned",
    )
    supporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="care_circle_memberships_received",
    )
    invited_email = models.EmailField(max_length=254)
    relationship_label = models.CharField(max_length=80, blank=True, default="")
    status = models.CharField(
        max_length=20,
        choices=MembershipStatus.choices,
        default=MembershipStatus.PENDING,
        db_index=True,
    )
    responded_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    revoked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="revoked_care_circle_memberships",
    )

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "invited_email"],
                condition=Q(status__in=[MembershipStatus.PENDING, MembershipStatus.ACTIVE]),
                name="uniq_active_or_pending_care_circle_invite",
            )
        ]

    def save(self, *args, **kwargs):
        if self.invited_email:
            self.invited_email = self.invited_email.strip().lower()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"CareCircleMembership({self.owner_id} -> {self.supporter_id}, {self.status})"


class CareCirclePermission(TimeStampedUUIDModel):
    """Granular opt-in sharing permissions (all default to False)."""

    membership = models.OneToOneField(
        CareCircleMembership,
        on_delete=models.CASCADE,
        related_name="permissions",
    )
    allow_mood = models.BooleanField(default=False)
    allow_stress = models.BooleanField(default=False)
    allow_energy = models.BooleanField(default=False)
    allow_sleep = models.BooleanField(default=False)
    allow_activities = models.BooleanField(default=False)
    allow_goals = models.BooleanField(default=False)
    allow_journals = models.BooleanField(default=False)

    def __str__(self) -> str:
        return f"CareCirclePermission({self.membership_id})"
