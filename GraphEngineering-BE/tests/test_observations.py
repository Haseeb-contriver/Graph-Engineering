"""Tests for Observation and linked Mood/Stress/Energy/Sleep validation and isolation."""
from datetime import date, timedelta

import pytest

from apps.observations.models import MoodRecord, Observation, StressRecord

from .factories import ObservationFactory


@pytest.mark.django_db
def test_create_full_observation_and_partial_update(user_client, user):
    today = date.today().isoformat()
    payload = {
        "observed_date": today,
        "journal_text": "Took an afternoon break and felt grounded.",
        "fatigue_level": 3,
        "mood_record": {"rating": 8, "label": "calm"},
        "stress_record": {"rating": 3, "triggers": "morning emails"},
        "energy_record": {"rating": 7},
        "sleep_record": {
            "duration_hours": "7.50",
            "quality_rating": 8,
            "bedtime": "23:00:00",
            "wake_time": "06:30:00",
        },
    }
    resp = user_client.post("/api/v1/observations/", payload, format="json")
    assert resp.status_code == 201
    data = resp.json()
    obs_id = data["id"]
    assert data["fatigue_level"] == 3
    assert data["mood_record"]["rating"] == 8
    assert data["stress_record"]["rating"] == 3
    assert data["energy_record"]["rating"] == 7
    assert data["sleep_record"]["duration_hours"] == "7.50"

    # Partial update modifies mood_record, removes stress_record, keeps energy_record
    patch_resp = user_client.patch(
        f"/api/v1/observations/{obs_id}/",
        {
            "mood_record": {"rating": 9, "label": "peaceful"},
            "stress_record": None,
        },
        format="json",
    )
    assert patch_resp.status_code == 200
    patched = patch_resp.json()
    assert patched["mood_record"]["rating"] == 9
    assert patched["stress_record"] is None
    assert patched["energy_record"]["rating"] == 7
    assert not StressRecord.objects.filter(observation_id=obs_id).exists()
    assert MoodRecord.objects.get(observation_id=obs_id).user_id == user.id


@pytest.mark.django_db
@pytest.mark.parametrize(
    "invalid_payload",
    [
        {"observed_date": date.today().isoformat(), "fatigue_level": 0},
        {"observed_date": date.today().isoformat(), "fatigue_level": 11},
        {"observed_date": date.today().isoformat(), "mood_record": {"rating": 0}},
        {"observed_date": date.today().isoformat(), "mood_record": {"rating": 11}},
        {"observed_date": date.today().isoformat(), "stress_record": {"rating": 12}},
        {"observed_date": date.today().isoformat(), "energy_record": {"rating": 0}},
        {
            "observed_date": date.today().isoformat(),
            "sleep_record": {"duration_hours": "-0.50"},
        },
        {
            "observed_date": date.today().isoformat(),
            "sleep_record": {"duration_hours": "24.50"},
        },
        {
            "observed_date": date.today().isoformat(),
            "sleep_record": {"duration_hours": "7.00", "quality_rating": 11},
        },
        {"observed_date": (date.today() + timedelta(days=5)).isoformat()},
    ],
)
def test_observation_metric_validation_boundaries(user_client, invalid_payload):
    resp = user_client.post("/api/v1/observations/", invalid_payload, format="json")
    assert resp.status_code == 400


@pytest.mark.django_db
def test_observation_filtering_and_cross_user_isolation(
    user_client, other_client, user, other_user
):
    d1 = date.today() - timedelta(days=3)
    d2 = date.today() - timedelta(days=1)
    obs1 = ObservationFactory(user=user, observed_date=d1, journal_text="Day one entry")
    obs2 = ObservationFactory(user=user, observed_date=d2, journal_text="")
    other_obs = ObservationFactory(user=other_user, observed_date=d2, journal_text="Secret")

    range_resp = user_client.get(
        f"/api/v1/observations/?start_date={d1.isoformat()}&end_date={d1.isoformat()}"
    )
    assert range_resp.status_code == 200
    assert [item["id"] for item in range_resp.json()["results"]] == [str(obs1.id)]

    journal_resp = user_client.get("/api/v1/observations/?has_journal=true")
    assert journal_resp.status_code == 200
    assert [item["id"] for item in journal_resp.json()["results"]] == [str(obs1.id)]

    bad_date = user_client.get("/api/v1/observations/?start_date=not-a-date")
    assert bad_date.status_code == 400

    # Cross-user isolation
    assert other_client.get(f"/api/v1/observations/{obs2.id}/").status_code == 404
    assert other_client.patch(
        f"/api/v1/observations/{obs1.id}/", {"journal_text": "Hijack"}, format="json"
    ).status_code == 404
    assert other_client.delete(f"/api/v1/observations/{obs1.id}/").status_code == 404
    assert user_client.get(f"/api/v1/observations/{other_obs.id}/").status_code == 404
    assert Observation.objects.filter(id=obs1.id).exists()
