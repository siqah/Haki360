from fastapi import APIRouter

router = APIRouter(prefix="/bhadr", tags=["bhadr"])


@router.get("/status")
def status():
    return {
        "module": "bhadr",
        "ready": False,
        "detail": "Stub. Scheduling and compliance follow-up are outside the MVP.",
    }
