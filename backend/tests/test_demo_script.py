from datetime import datetime, timezone

from sqlalchemy import func, select

from app.db.seed.cases import (
    DEMO_REFERENCE,
    PUBLIC_SUMMARY,
    SECRET_NOTE,
)
from app.db.seed.demo_script import reset
from app.db.seed.users import USERS
from app.modules.cases.models import Case
from tests.conftest import auth_header, login


def _demo_case(client, token) -> dict:
    response = client.get("/api/v1/cases?page_size=100", headers=auth_header(token))
    assert response.status_code == 200, response.text
    return next(
        item for item in response.json()["items"] if item["reference"] == DEMO_REFERENCE
    )


def test_every_seeded_user_can_log_in(client, seeded):
    for email, full_name, role_name, unit_code in USERS:
        token = login(client, email)
        me = client.get("/api/v1/auth/me", headers=auth_header(token))
        assert me.status_code == 200, me.text
        assert me.json()["user"]["email"] == email
        assert me.json()["user"]["full_name"] == full_name
        assert me.json()["user"]["role"] == role_name
        assert me.json()["user"]["unit_code"] == unit_code


def test_seeded_demo_case_contains_the_expected_demo_conditions(client, seeded):
    admin = login(client, "ada.admin@haki360.co.ke")
    demo = _demo_case(client, admin)

    assert demo["status"] == "investigating"
    assert demo["public_summary"] == PUBLIC_SUMMARY
    assert demo["internal_notes"] == SECRET_NOTE
    assert demo["assignee_id"] is not None

    last_activity = datetime.fromisoformat(demo["last_activity_at"].replace("Z", "+00:00"))
    if last_activity.tzinfo is None:
        last_activity = last_activity.replace(tzinfo=timezone.utc)
    age_days = (datetime.now(timezone.utc) - last_activity).total_seconds() / 86400
    assert 20.99 <= age_days <= 21.01


def test_reset_can_be_run_more_than_once(client, seeded):
    first = seeded.scalar(select(func.count()).select_from(Case))
    reset(seeded)
    second = seeded.scalar(select(func.count()).select_from(Case))
    assert first == second == 2


def test_demo_can_be_walked_end_to_end_without_manual_db_edits(client, seeded):
    intake = login(client, "ina.intake@haki360.co.ke")
    investigator = login(client, "ivy.investigator@haki360.co.ke")
    supervisor = login(client, "sam.supervisor@haki360.co.ke")
    admin = login(client, "ada.admin@haki360.co.ke")

    demo = _demo_case(client, intake)

    journey = client.get(f"/api/v1/journey/{DEMO_REFERENCE}")
    assert journey.status_code == 200
    assert journey.json()["milestone"] == "in_progress"

    pulse = client.get(
        f"/api/v1/pulse/cases/{demo['id']}", headers=auth_header(investigator)
    )
    assert pulse.status_code == 200
    assert pulse.json()["score"] == 30

    simulation = client.post(
        "/api/v1/simulator/run",
        headers=auth_header(supervisor),
        json={"extra_cases": 3},
    )
    assert simulation.status_code == 200
    assert len(simulation.json()["baseline"]) >= 2

    task = client.post(
        f"/api/v1/cases/{demo['id']}/tasks",
        headers=auth_header(investigator),
        json={"title": "Contact the complainant"},
    )
    assert task.status_code == 201, task.text

    upload = client.post(
        f"/api/v1/cases/{demo['id']}/evidence",
        headers=auth_header(investigator),
        files={
            "upload": (
                "demo-note.txt",
                b"Date of incident: 2026-10-01\nBoundary marker was moved.",
                "text/plain",
            )
        },
        data={"access_class": "internal"},
    )
    assert upload.status_code == 201, upload.text

    extraction = client.post(
        f"/api/v1/cases/{demo['id']}/evidence/{upload.json()['id']}/extract",
        headers=auth_header(investigator),
    )
    assert extraction.status_code == 201, extraction.text
    assert extraction.json()[0]["field"]["citation"]["quote"] == "2026-10-01"

    audit = client.get("/api/v1/audit/verify", headers=auth_header(admin))
    assert audit.status_code == 200
    assert audit.json()["valid"] is True
