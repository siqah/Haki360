from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.tasks.models import Task


class TaskRepository:
    def __init__(self, db: Session):
        self.db = db

    def add(self, task: Task) -> Task:
        self.db.add(task)
        self.db.flush()
        return task

    def get(self, task_id: str) -> Task | None:
        return self.db.get(Task, task_id)

    def list_for_case(self, case_id: str) -> list[Task]:
        stmt = select(Task).where(Task.case_id == case_id)
        return list(self.db.scalars(stmt))

    def list_open(self) -> list[Task]:
        stmt = select(Task).where(Task.status.in_(["open", "blocked"]))
        return list(self.db.scalars(stmt))
