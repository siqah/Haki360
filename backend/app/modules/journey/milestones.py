from dataclasses import dataclass


@dataclass(frozen=True)
class Milestone:
    key: str
    label: str


_MAP = {
    "submitted": Milestone("received", "Received"),
    "screening": Milestone("received", "Received"),
    "assigned": Milestone("in_progress", "In progress"),
    "investigating": Milestone("in_progress", "In progress"),
    "pending_decision": Milestone("decision", "Decision"),
    "closed": Milestone("closed", "Closed"),
    "rejected": Milestone("closed", "Closed"),
}


def public_milestone(status: str) -> Milestone | None:
    return _MAP.get(status)
