from pydantic import BaseModel, Field


class OfficerLoad(BaseModel):
    officer_id: str
    name: str
    open_cases: int


class ScenarioInput(BaseModel):
    extra_cases: int = Field(default=0, ge=0)
    reassign_from_id: str | None = None
    reassign_to_id: str | None = None
    reassign_count: int = Field(default=0, ge=0)


class SimulationResult(BaseModel):
    baseline: list[OfficerLoad]
    scenario: list[OfficerLoad]
    note: str = "Read-only simulation. Assignments were not changed."
