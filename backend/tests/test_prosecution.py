from app.db.seed.cases import DEMO_REFERENCE
from tests.conftest import auth_header, login


def _demo_case(client, token) -> dict:
    response = client.get("/api/v1/cases?page_size=100", headers=auth_header(token))
    assert response.status_code == 200, response.text
    return next(
        item for item in response.json()["items"] if item["reference"] == DEMO_REFERENCE
    )


def test_prosecution_module_reports_ready(client):
    response = client.get("/api/v1/prosecution/status")
    assert response.status_code == 200
    assert response.json()["ready"] is True


def test_prosecution_file_lifecycle(client, seeded):
    investigator = login(client, "ivy.investigator@haki360.co.ke")
    case = _demo_case(client, investigator)

    created = client.post(
        f"/api/v1/cases/{case['id']}/prosecution",
        headers=auth_header(investigator),
        json={
            "charge": "Land fraud",
            "court": "Nairobi Magistrates Court",
            "file_number": "CR-2026-001",
            "notes": "Bundle prepared for filing.",
        },
    )
    assert created.status_code == 201, created.text
    file_id = created.json()["id"]
    assert created.json()["status"] == "prepared"
    assert created.json()["filed_at"] is None

    filed = client.patch(
        f"/api/v1/prosecution/{file_id}",
        headers=auth_header(investigator),
        json={"status": "filed", "next_hearing_at": "2026-12-15T09:00:00Z"},
    )
    assert filed.status_code == 200, filed.text
    assert filed.json()["status"] == "filed"
    assert filed.json()["filed_at"] is not None
    assert filed.json()["next_hearing_at"].startswith("2026-12-15T09:00:00")

    listing = client.get(
        f"/api/v1/cases/{case['id']}/prosecution",
        headers=auth_header(investigator),
    )
    assert listing.status_code == 200
    assert [item["id"] for item in listing.json()] == [file_id]


def test_prosecution_rejects_non_staff_and_bad_status(client, seeded):
    complainant = login(client, "cathy.complainant@haki360.co.ke")
    intake = login(client, "ina.intake@haki360.co.ke")
    investigator = login(client, "ivy.investigator@haki360.co.ke")
    case = _demo_case(client, investigator)

    denied = client.post(
        f"/api/v1/cases/{case['id']}/prosecution",
        headers=auth_header(complainant),
        json={"charge": "Test", "court": "Test court"},
    )
    assert denied.status_code == 403

    intake_denied = client.post(
        f"/api/v1/cases/{case['id']}/prosecution",
        headers=auth_header(intake),
        json={"charge": "Test", "court": "Test court"},
    )
    assert intake_denied.status_code == 403

    created = client.post(
        f"/api/v1/cases/{case['id']}/prosecution",
        headers=auth_header(investigator),
        json={"charge": "Test", "court": "Test court"},
    )
    assert created.status_code == 201, created.text

    invalid = client.patch(
        f"/api/v1/prosecution/{created.json()['id']}",
        headers=auth_header(investigator),
        json={"status": "not-a-status"},
    )
    assert invalid.status_code == 422


def test_prosecution_mutations_are_audited(client, seeded):
    admin = login(client, "ada.admin@haki360.co.ke")
    investigator = login(client, "ivy.investigator@haki360.co.ke")
    case = _demo_case(client, investigator)

    response = client.post(
        f"/api/v1/cases/{case['id']}/prosecution",
        headers=auth_header(investigator),
        json={"charge": "Bribery", "court": "Anti-Corruption Court"},
    )
    assert response.status_code == 201, response.text

    audit = client.get("/api/v1/audit/verify", headers=auth_header(admin))
    assert audit.status_code == 200
    assert audit.json()["valid"] is True

    events = client.get("/api/v1/audit/events?limit=100", headers=auth_header(admin))
    actions = {event["action"] for event in events.json()}
    assert "prosecution.created" in actions
