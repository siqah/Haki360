import pytest

from app.core.exceptions import ConflictError
from app.modules.cases.state_machine import assert_transition
from tests.conftest import auth_header, login


def test_allowed_and_blocked_transitions():
    assert_transition("submitted", "screening")
    assert_transition("investigating", "pending_decision")
    assert_transition("pending_decision", "closed")
    with pytest.raises(ConflictError):
        assert_transition("submitted", "closed")
    with pytest.raises(ConflictError):
        assert_transition("closed", "investigating")


def test_api_rejects_illegal_transition(client, seeded):
    token = login(client, "ivy.investigator@haki360.co.ke")
    listing = client.get("/api/v1/cases", headers=auth_header(token))
    case_id = next(
        item["id"] for item in listing.json()["items"] if item["reference"] == "HAKI-2026-000002"
    )
    response = client.post(
        f"/api/v1/cases/{case_id}/transition",
        headers=auth_header(token),
        json={"status": "closed"},
    )
    assert response.status_code == 409
