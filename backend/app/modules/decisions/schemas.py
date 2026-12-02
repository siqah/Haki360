from datetime import datetime

from pydantic import BaseModel, Field


class DecisionCreate(BaseModel):
    decision_type: str = Field(min_length=1, max_length=80)
    rationale: str = Field(min_length=1)
    resulting_status: str | None = None
    approve: bool = False


class DecisionRead(BaseModel):
    id: str
    case_id: str
    decision_type: str
    rationale: str
    status: str
    resulting_status: str | None
    decided_by_id: str
    approved_by_id: str | None
    created_at: datetime
