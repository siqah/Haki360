from datetime import datetime, timedelta, timezone

from app.modules.pulse.config import PulseThresholds
from app.modules.pulse.engine import score_case
from app.modules.pulse.rules import (
    PulseCase,
    inactivity,
    missing_consent,
    overdue_task,
    unassigned,
)
from tests.conftest import auth_header, login

NOW = datetime(2026, 12, 2, 12, 0, tzinfo=timezone.utc)
THRESHOLDS = PulseThresholds(
    inactivity_days=21,
    inactivity_weight=30,
    unassigned_weight=20,
    overdue_task_weight=25,
    missing_consent_weight=15,
)


def make_case(**overrides) -> PulseCase:
    values = {
        "case_id": "case-1",
        "status": "investigating",
        "last_activity_at": NOW - timedelta(days=21),
        "assignee_id": None,
        "has_overdue_task": False,
        "complainant_consent": True,
    }
    values.update(overrides)
    return PulseCase(**values)


def test_inactivity_rule_hits_at_threshold_and_ignores_closed_cases():
    hit = inactivity(make_case(), THRESHOLDS, NOW)
    assert hit is not None
    assert hit.rule == "inactivity"
    assert hit.weight == 30
    assert hit.fields == ["last_activity_at"]

    assert inactivity(make_case(last_activity_at=NOW - timedelta(days=20)), THRESHOLDS, NOW) is None
    assert inactivity(make_case(status="closed"), THRESHOLDS, NOW) is None


def test_unassigned_rule_reports_assignee_field():
    hit = unassigned(make_case(assignee_id=None), THRESHOLDS, NOW)
    assert hit is not None
    assert hit.rule == "unassigned"
    assert hit.weight == 20
    assert hit.fields == ["assignee_id"]
    assert unassigned(make_case(assignee_id="officer-1"), THRESHOLDS, NOW) is None


def test_overdue_task_rule_reports_task_due_date():
    hit = overdue_task(make_case(has_overdue_task=True), THRESHOLDS, NOW)
    assert hit is not None
    assert hit.rule == "overdue_task"
    assert hit.fields == ["tasks.due_at"]
    assert overdue_task(make_case(has_overdue_task=False), THRESHOLDS, NOW) is None


def test_missing_consent_rule_only_fires_when_consent_was_denied():
    hit = missing_consent(make_case(complainant_consent=False), THRESHOLDS, NOW)
    assert hit is not None
    assert hit.rule == "missing_consent"
    assert hit.fields == ["parties.consent_given"]
    assert missing_consent(make_case(complainant_consent=True), THRESHOLDS, NOW) is None
    assert missing_consent(make_case(complainant_consent=None), THRESHOLDS, NOW) is None


def test_engine_sums_reasons_and_returns_matching_next_steps():
    result = score_case(
        make_case(has_overdue_task=True, complainant_consent=False),
        thresholds=THRESHOLDS,
        now=NOW,
    )
    assert result.score == 30 + 20 + 25 + 15
    assert {reason.rule for reason in result.reasons} == {
        "inactivity",
        "unassigned",
        "overdue_task",
        "missing_consent",
    }
    assert len(result.next_steps) == len(result.reasons)


def test_engine_caps_score_at_one_hundred():
    heavy = PulseThresholds(21, 100, 100, 100, 100)
    result = score_case(
        make_case(has_overdue_task=True, complainant_consent=False),
        thresholds=heavy,
        now=NOW,
    )
    assert result.score == 100


def test_pulse_api_returns_rules_and_fields_for_demo_case(client, seeded):
    token = login(client, "ivy.investigator@haki360.co.ke")
    listing = client.get("/api/v1/cases?page_size=50", headers=auth_header(token))
    demo = next(
        item for item in listing.json()["items"] if item["reference"] == "HAKI-2026-000021"
    )

    response = client.get(
        f"/api/v1/pulse/cases/{demo['id']}", headers=auth_header(token)
    )
    assert response.status_code == 200, response.text
    payload = response.json()
    assert payload["score"] == 30
    assert payload["reasons"][0]["rule"] == "inactivity"
    assert payload["reasons"][0]["fields"] == ["last_activity_at"]
    assert payload["next_steps"]
