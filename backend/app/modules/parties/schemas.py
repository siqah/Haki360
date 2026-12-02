from pydantic import BaseModel, Field


class PartyCreate(BaseModel):
    role: str = Field(pattern="^(complainant|respondent)$")
    full_name: str = Field(min_length=1, max_length=200)
    contact: str = ""
    consent_given: bool = False
    is_anonymous: bool = False
    user_id: str | None = None


class PartyRead(BaseModel):
    id: str
    case_id: str
    role: str
    full_name: str
    contact: str
    consent_given: bool
    is_anonymous: bool
    user_id: str | None
