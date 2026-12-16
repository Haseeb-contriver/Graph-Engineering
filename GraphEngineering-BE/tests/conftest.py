"""Shared pytest fixtures for Mental Wellness Platform backend tests."""
import pytest
from rest_framework.test import APIClient

from .factories import UserFactory


@pytest.fixture
def api_client() -> APIClient:
    """Unauthenticated DRF APIClient."""
    return APIClient()


@pytest.fixture
def user(db):
    """Primary authenticated user fixture."""
    return UserFactory(email="alice@example.com", full_name="Alice Wellness")


@pytest.fixture
def other_user(db):
    """Secondary isolated user fixture."""
    return UserFactory(email="bob@example.com", full_name="Bob Isolated")


@pytest.fixture
def supporter_user(db):
    """Supporter user fixture for Care Circle tests."""
    return UserFactory(email="carol@example.com", full_name="Carol Supporter")


@pytest.fixture
def user_client(user) -> APIClient:
    """APIClient authenticated as the primary user."""
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def other_client(other_user) -> APIClient:
    """APIClient authenticated as the secondary user."""
    client = APIClient()
    client.force_authenticate(user=other_user)
    return client


@pytest.fixture
def supporter_client(supporter_user) -> APIClient:
    """APIClient authenticated as the Care Circle supporter."""
    client = APIClient()
    client.force_authenticate(user=supporter_user)
    return client
