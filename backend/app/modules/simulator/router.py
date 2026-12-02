from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import require_roles
from app.modules.simulator.schemas import ScenarioInput, SimulationResult
from app.modules.simulator.service import SimulatorService

router = APIRouter(prefix="/simulator", tags=["simulator"])


@router.post("/run", response_model=SimulationResult)
def run_simulation(
    payload: ScenarioInput,
    actor=Depends(require_roles("supervisor")),
    db=Depends(get_db),
):
    return SimulatorService(db).run(payload)
