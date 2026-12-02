from app.modules.simulator.engine import simulate
from app.modules.simulator.schemas import OfficerLoad, ScenarioInput
from tests.conftest import auth_header, login


def load(officer_id: str, open_cases: int) -> OfficerLoad:
    return OfficerLoad(officer_id=officer_id, name=officer_id.title(), open_cases=open_cases)


def test_simulation_reassigns_load_without_mutating_baseline():
    officers = [load("ivy", 5), load("noah", 1)]
    result = simulate(
        officers,
        ScenarioInput(reassign_from_id="ivy", reassign_to_id="noah", reassign_count=3),
    )

    assert [(item.officer_id, item.open_cases) for item in result.baseline] == [
        ("ivy", 5),
        ("noah", 1),
    ]
    assert [(item.officer_id, item.open_cases) for item in result.scenario] == [
        ("ivy", 2),
        ("noah", 4),
    ]
    assert officers[0].open_cases == 5


def test_simulation_cannot_move_more_cases_than_the_source_has():
    result = simulate(
        [load("ivy", 2), load("noah", 0)],
        ScenarioInput(reassign_from_id="ivy", reassign_to_id="noah", reassign_count=99),
    )
    assert [(item.officer_id, item.open_cases) for item in result.scenario] == [
        ("ivy", 0),
        ("noah", 2),
    ]


def test_simulation_adds_extra_cases_to_target():
    result = simulate(
        [load("ivy", 2), load("noah", 1)],
        ScenarioInput(reassign_from_id="ivy", reassign_to_id="noah", extra_cases=4),
    )
    assert [(item.officer_id, item.open_cases) for item in result.scenario] == [
        ("ivy", 2),
        ("noah", 5),
    ]


def _assignment_snapshot(client, token) -> dict[str, str | None]:
    response = client.get("/api/v1/cases?page_size=100", headers=auth_header(token))
    assert response.status_code == 200, response.text
    return {item["id"]: item.get("assignee_id") for item in response.json()["items"]}


def test_simulator_api_is_read_only(client, seeded):
    supervisor = login(client, "sam.supervisor@haki360.co.ke")
    users = client.get("/api/v1/users?page_size=50", headers=auth_header(supervisor))
    ivy = next(user for user in users.json()["items"] if user["email"] == "ivy.investigator@haki360.co.ke")
    noah = next(user for user in users.json()["items"] if user["email"] == "noah.investigator@haki360.co.ke")

    before = _assignment_snapshot(client, supervisor)
    response = client.post(
        "/api/v1/simulator/run",
        headers=auth_header(supervisor),
        json={
            "reassign_from_id": ivy["id"],
            "reassign_to_id": noah["id"],
            "reassign_count": 1,
            "extra_cases": 2,
        },
    )
    assert response.status_code == 200, response.text
    assert response.json()["note"] == "Read-only simulation. Assignments were not changed."
    assert _assignment_snapshot(client, supervisor) == before


def test_simulator_requires_supervisor_or_admin(client, seeded):
    investigator = login(client, "ivy.investigator@haki360.co.ke")
    response = client.post(
        "/api/v1/simulator/run",
        headers=auth_header(investigator),
        json={},
    )
    assert response.status_code == 403
