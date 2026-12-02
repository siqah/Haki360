from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import require_staff
from app.modules.tasks.schemas import TaskCreate, TaskRead, TaskUpdate
from app.modules.tasks.service import TaskService

router = APIRouter(tags=["tasks"])


@router.get("/cases/{case_id}/tasks", response_model=list[TaskRead])
def list_tasks(case_id: str, actor=Depends(require_staff), db=Depends(get_db)):
    return TaskService(db).list_for_case(case_id, actor)


@router.post("/cases/{case_id}/tasks", response_model=TaskRead, status_code=201)
def create_task(
    case_id: str,
    payload: TaskCreate,
    actor=Depends(require_staff),
    db=Depends(get_db),
):
    return TaskService(db).create(case_id, payload, actor=actor)


@router.patch("/tasks/{task_id}", response_model=TaskRead)
def update_task(
    task_id: str,
    payload: TaskUpdate,
    actor=Depends(require_staff),
    db=Depends(get_db),
):
    return TaskService(db).update(task_id, payload, actor=actor)
