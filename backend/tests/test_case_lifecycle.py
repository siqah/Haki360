from tests.conftest import auth_header, login


def test_submit_assign_investigate_update_close(client, seeded):
    intake = login(client, "ina.intake@haki360.co.ke")
    opened = client.post(
        "/api/v1/intake/staff",
        headers=auth_header(intake),
        json={
            "title": "Unpaid wages at a depot",
            "summary": "Workers say wages stopped in October.",
            "public_summary": "A wages complaint has been received.",
            "county": "Kisumu",
            "category": "labour",
            "complainant_name": "Peter Otieno",
            "complainant_contact": "peter@example.com",
            "consent_given": True,
        },
    )
    assert opened.status_code == 201, opened.text
    case_id = opened.json()["case"]["id"]
    assert opened.json()["case"]["status"] == "submitted"

    users = client.get("/api/v1/users?page_size=50", headers=auth_header(intake))
    ivy = next(item for item in users.json()["items"] if item["email"] == "ivy.investigator@haki360.co.ke")
    assigned = client.post(
        f"/api/v1/cases/{case_id}/assign",
        headers=auth_header(intake),
        json={"assignee_id": ivy["id"]},
    )
    assert assigned.status_code == 200, assigned.text
    assert assigned.json()["status"] == "assigned"
    assert assigned.json()["assignee_id"] == ivy["id"]

    investigator = login(client, "ivy.investigator@haki360.co.ke")
    moved = client.post(
        f"/api/v1/cases/{case_id}/transition",
        headers=auth_header(investigator),
        json={"status": "investigating", "note": "Site visit booked"},
    )
    assert moved.status_code == 200, moved.text
    assert moved.json()["status"] == "investigating"

    task = client.post(
        f"/api/v1/cases/{case_id}/tasks",
        headers=auth_header(investigator),
        json={"title": "Collect wage records"},
    )
    assert task.status_code == 201, task.text
    updated = client.patch(
        f"/api/v1/tasks/{task.json()['id']}",
        headers=auth_header(investigator),
        json={"status": "done"},
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "done"

    supervisor = login(client, "sam.supervisor@haki360.co.ke")
    recommended = client.post(
        f"/api/v1/cases/{case_id}/decisions",
        headers=auth_header(supervisor),
        json={
            "decision_type": "recommend_close",
            "rationale": "Records support closure.",
            "resulting_status": "pending_decision",
            "approve": True,
        },
    )
    assert recommended.status_code == 201, recommended.text
    closed = client.post(
        f"/api/v1/cases/{case_id}/decisions",
        headers=auth_header(supervisor),
        json={
            "decision_type": "approve_close",
            "rationale": "Supervisor sign-off.",
            "resulting_status": "closed",
            "approve": True,
        },
    )
    assert closed.status_code == 201, closed.text
    final = client.get(f"/api/v1/cases/{case_id}", headers=auth_header(supervisor))
    assert final.json()["status"] == "closed"
