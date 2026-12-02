from sqlalchemy.orm import Session

from app.modules.cases.service import CaseService
from app.modules.simulator.engine import simulate
from app.modules.simulator.schemas import OfficerLoad, ScenarioInput, SimulationResult
from app.modules.users.service import UserService


class SimulatorService:
    def __init__(self, db: Session):
        self.db = db
        self.cases = CaseService(db)
        self.users = UserService(db)

    def run(self, scenario: ScenarioInput) -> SimulationResult:
        counts = self.cases.open_assignment_counts()
        officers = [
            OfficerLoad(
                officer_id=user.id,
                name=user.full_name,
                open_cases=counts.get(user.id, 0),
            )
            for user in self.users.list_officers()
        ]
        return simulate(officers, scenario)

    def assignment_snapshot(self) -> list[tuple[str, str | None]]:
        return self.cases.assignment_snapshot()
