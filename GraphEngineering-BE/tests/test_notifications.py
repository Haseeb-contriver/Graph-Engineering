"""Tests for user-isolated Notifications and read-status controls."""
import pytest

from apps.notifications.models import NotificationType

from .factories import NotificationFactory


@pytest.mark.django_db
def test_notifications_list_filtering_mark_read_and_isolation(
    user_client, other_client, user, other_user
):
    n1 = NotificationFactory(user=user, notification_type=NotificationType.WELLNESS_REMINDER)
    n2 = NotificationFactory(user=user, notification_type=NotificationType.SYSTEM)
    other_notif = NotificationFactory(user=other_user)

    list_resp = user_client.get("/api/v1/notifications/?is_read=false")
    assert list_resp.status_code == 200
    assert len(list_resp.json()["results"]) == 2

    count_resp = user_client.get("/api/v1/notifications/unread-count/")
    assert count_resp.status_code == 200
    assert count_resp.json()["unread_count"] == 2

    # Mark single notification read
    mark_one = user_client.post(f"/api/v1/notifications/{n1.id}/mark-read/")
    assert mark_one.status_code == 200
    assert mark_one.json()["is_read"] is True
    assert mark_one.json()["read_at"] is not None

    assert user_client.get("/api/v1/notifications/unread-count/").json()["unread_count"] == 1

    # Cross-user isolation
    assert other_client.get(f"/api/v1/notifications/{n2.id}/").status_code == 404
    assert other_client.post(f"/api/v1/notifications/{n2.id}/mark-read/").status_code == 404
    assert user_client.get(f"/api/v1/notifications/{other_notif.id}/").status_code == 404

    # Mark all remaining read
    mark_all = user_client.post("/api/v1/notifications/mark-all-read/")
    assert mark_all.status_code == 200
    assert mark_all.json()["marked_read_count"] == 1
    assert user_client.get("/api/v1/notifications/unread-count/").json()["unread_count"] == 0

    other_notif.refresh_from_db()
    assert other_notif.is_read is False
