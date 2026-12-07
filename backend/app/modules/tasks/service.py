from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, NotFoundError
from app.core.permissions import is_staff
from app.db.base import utcnow
from app.modules.audit.ledger import append
from app.modules.cases.service import CaseService
from app.modules.tasks.models import Task
from app.modules.tasks.repository import TaskRepository
from app.modules.tasks.schemas import TaskCreate, TaskRead, TaskUpdate


def to_read(task: Task) -> TaskRead:
    return TaskRead(
        id=task.id,
        case_id=task.case_id,
        title=task.title,
        status=task.status,
        assignee_id=task.assignee_id,
        due_at=task.due_at,
        blocker_note=task.blocker_note,
    )


class TaskService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = TaskRepository(db)
        self.cases = CaseService(db)

    def list_for_case(self, case_id: str, actor) -> list[TaskRead]:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        self.cases.get_for_actor(case_id, actor)
        return [to_read(task) for task in self.repo.list_for_case(case_id)]

    def create(self, case_id: str, payload: TaskCreate, *, actor) -> TaskRead:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        case = self.cases.get_for_actor(case_id, actor)
        task = Task(
            case_id=case.id,
            title=payload.title,
            assignee_id=payload.assignee_id,
            due_at=payload.due_at,
        )
        self.repo.add(task)
        case.last_activity_at = utcnow()
        append(
            self.db,
            actor_id=actor.id,
            action="task.created",
            entity_type="task",
            entity_id=task.id,
            payload={"case_id": case.id, "title": task.title},
        )
        return to_read(task)

    def update(self, task_id: str, payload: TaskUpdate, *, actor) -> TaskRead:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        task = self.repo.get(task_id)
        if task is None:
            raise NotFoundError("Task not found")
        self.cases.get_for_actor(task.case_id, actor)
        if payload.status is not None:
            task.status = payload.status
        if payload.blocker_note is not None:
            task.blocker_note = payload.blocker_note
            if payload.blocker_note and payload.status is None:
                task.status = "blocked"
        if payload.due_at is not None:
            task.due_at = payload.due_at
        self.db.flush()
        append(
            self.db,
            actor_id=actor.id,
            action="task.updated",
            entity_type="task",
            entity_id=task.id,
            payload={"case_id": task.case_id, "status": task.status},
        )
        return to_read(task)

    def overdue_case_ids(self, now=None) -> set[str]:
        moment = now or utcnow()
        overdue = set()
        for task in self.repo.list_open():
            if task.due_at is not None and _aware(task.due_at) < moment:
                overdue.add(task.case_id)
        return overdue


def _aware(moment):
    from datetime import timezone

    if moment.tzinfo is None:
        return moment.replace(tzinfo=timezone.utc)
    return moment
