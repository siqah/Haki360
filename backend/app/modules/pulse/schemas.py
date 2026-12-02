from pydantic import BaseModel, Field


class Reason(BaseModel):
    rule: str
    weight: int
    detail: str
    fields: list[str] = Field(min_length=1)


class RiskResult(BaseModel):
    """Contract for Justice Pulse. AI and API clients should treat this shape as stable."""

    score: int
    reasons: list[Reason]
    next_steps: list[str]
