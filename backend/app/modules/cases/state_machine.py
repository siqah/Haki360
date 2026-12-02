from app.core.exceptions import ConflictError

DRAFT = "draft"
SUBMITTED = "submitted"
SCREENING = "screening"
ASSIGNED = "assigned"
INVESTIGATING = "investigating"
PENDING_DECISION = "pending_decision"
CLOSED = "closed"
REJECTED = "rejected"

STATUSES = {
    DRAFT,
    SUBMITTED,
    SCREENING,
    ASSIGNED,
    INVESTIGATING,
    PENDING_DECISION,
    CLOSED,
    REJECTED,
}

TRANSITIONS: dict[str, set[str]] = {
    DRAFT: {SUBMITTED},
    SUBMITTED: {SCREENING, REJECTED},
    SCREENING: {ASSIGNED, REJECTED},
    ASSIGNED: {INVESTIGATING, SCREENING},
    INVESTIGATING: {PENDING_DECISION, ASSIGNED},
    PENDING_DECISION: {CLOSED, INVESTIGATING},
    CLOSED: set(),
    REJECTED: set(),
}


def assert_transition(current: str, new_status: str) -> None:
    if new_status not in STATUSES:
        raise ConflictError(f"Unknown status '{new_status}'")
    allowed = TRANSITIONS.get(current, set())
    if new_status not in allowed:
        raise ConflictError(f"Cannot move a case from {current} to {new_status}")
