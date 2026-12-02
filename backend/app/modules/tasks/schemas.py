from datetime import datetime

from pydantic import BaseModel, Field


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    assignee_id: str | None = None
    due_at: datetime | None = None


class TaskUpdate(BaseModel):
    status: str | None = Field(default=None, pattern="^(open|blocked|done)$")
    blocker_note: str | None = None
    due_at: datetime | None = None


class TaskRead(BaseModel):
    id: str
    case_id: str
    title: str
    status: str
    assignee_id: str | None
    due_at: datetime | None
    blocker_note: str
