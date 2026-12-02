from app.db.seed.cases import COMPLAINANT_REFERENCE, DEMO_REFERENCE, SECRET_NOTE
from tests.conftest import auth_header, login


def _case_by_reference(client, token, reference):
    response = client.get("/api/v1/cases", headers=auth_header(token))
    assert response.status_code == 200, response.text
    return next(item for item in response.json()["items"] if item["reference"] == reference)


def test_complainant_cannot_see_internal_notes_or_other_cases(client, seeded):
    token = login(client, "cathy.complainant@haki360.co.ke")
    own = _case_by_reference(client, token, COMPLAINANT_REFERENCE)
    body = client.get(f"/api/v1/cases/{own['id']}", headers=auth_header(token))
    assert body.status_code == 200
    payload = body.json()
    assert SECRET_NOTE not in body.text
    assert "internal_notes" not in payload
    assert "assignee_id" not in payload

    staff = login(client, "ivy.investigator@haki360.co.ke")
    hidden = _case_by_reference(client, staff, DEMO_REFERENCE)
    denied = client.get(f"/api/v1/cases/{hidden['id']}", headers=auth_header(token))
    assert denied.status_code == 404

    visible = client.get(f"/api/v1/cases/{hidden['id']}", headers=auth_header(staff))
    assert visible.status_code == 200
    assert visible.json()["internal_notes"] == SECRET_NOTE
