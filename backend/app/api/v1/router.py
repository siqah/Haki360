from fastapi import APIRouter

from app.modules.audit.router import router as audit_router
from app.modules.auth.router import router as auth_router
from app.modules.bhadr.router import router as bhadr_router
from app.modules.cases.router import router as cases_router
from app.modules.decisions.router import router as decisions_router
from app.modules.evidence.router import router as evidence_router
from app.modules.evidence_dna.router import router as dna_router
from app.modules.intake.router import router as intake_router
from app.modules.journey.router import router as journey_router
from app.modules.notifications.router import router as notifications_router
from app.modules.parties.router import router as parties_router
from app.modules.prosecution.router import router as prosecution_router
from app.modules.pulse.router import router as pulse_router
from app.modules.reports.router import router as reports_router
from app.modules.simulator.router import router as simulator_router
from app.modules.tasks.router import router as tasks_router
from app.modules.triage.router import router as triage_router
from app.modules.users.router import router as users_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(intake_router)
api_router.include_router(cases_router)
api_router.include_router(parties_router)
api_router.include_router(evidence_router)
api_router.include_router(tasks_router)
api_router.include_router(decisions_router)
api_router.include_router(audit_router)
api_router.include_router(pulse_router)
api_router.include_router(simulator_router)
api_router.include_router(dna_router)
api_router.include_router(journey_router)
api_router.include_router(notifications_router)
api_router.include_router(reports_router)
api_router.include_router(triage_router)
api_router.include_router(bhadr_router)
api_router.include_router(prosecution_router)
