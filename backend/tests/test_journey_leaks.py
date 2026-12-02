from app.db.seed.cases import DEMO_REFERENCE, PUBLIC_SUMMARY, SECRET_NOTE
from app.modules.journey.milestones import public_milestone

PUBLIC_KEYS = {
    "reference",
    "milestone",
    "milestone_label",
    "public_summary",
    "county",
    "updated_at",
}

FORBIDDEN_TERMS = {
    "internal_notes",
    "assignee_id",
    "parties",
    "contact",
    "created_by_id",
    "possible_duplicate_of_id",
}


def test_journey_returns_only_public_fields(client, seeded):
    response = client.get(f"/api/v1/journey/{DEMO_REFERENCE}")
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == PUBLIC_KEYS
    assert body["reference"] == DEMO_REFERENCE
    assert body["public_summary"] == PUBLIC_SUMMARY
    assert "summary" not in body
    assert SECRET_NOTE not in response.text
    for term in FORBIDDEN_TERMS:
        assert term not in response.text


def test_journey_unknown_reference_is_not_revealed(client, seeded):
    response = client.get("/api/v1/journey/HAKI-9999-999999")
    assert response.status_code == 404
    assert "No public record matches that reference" in response.text


def test_public_milestone_mapping_hides_internal_statuses():
    assert public_milestone("submitted").key == "received"
    assert public_milestone("screening").key == "received"
    assert public_milestone("assigned").key == "in_progress"
    assert public_milestone("investigating").key == "in_progress"
    assert public_milestone("pending_decision").key == "decision"
    assert public_milestone("closed").key == "closed"
    assert public_milestone("rejected").key == "closed"
    assert public_milestone("draft") is None
