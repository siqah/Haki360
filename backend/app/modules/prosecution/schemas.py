from datetime import datetime

from pydantic import BaseModel, Field


class ProsecutionFileCreate(BaseModel):
    charge: str = Field(min_length=1, max_length=300)
    court: str = Field(min_length=1, max_length=200)
    file_number: str = Field(default="", max_length=80)
    prosecutor_id: str | None = None
    filed_at: datetime | None = None
    next_hearing_at: datetime | None = None
    notes: str = ""


class ProsecutionFileUpdate(BaseModel):
    charge: str | None = Field(default=None, min_length=1, max_length=300)
    court: str | None = Field(default=None, min_length=1, max_length=200)
    file_number: str | None = Field(default=None, max_length=80)
    prosecutor_id: str | None = None
    status: str | None = Field(
        default=None, pattern="^(prepared|filed|hearing|concluded|withdrawn)$"
    )
    filed_at: datetime | None = None
    next_hearing_at: datetime | None = None
    notes: str | None = None


class ProsecutionFileRead(BaseModel):
    id: str
    case_id: str
    charge: str
    court: str
    file_number: str
    prosecutor_id: str | None
    status: str
    filed_at: datetime | None
    next_hearing_at: datetime | None
    notes: str
    created_by_id: str | None
    created_at: datetime
    updated_at: datetime
