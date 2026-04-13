"""
Task routes: update and delete individual tasks.

Task creation and listing live under /projects/{id}/tasks in the projects router.
"""

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_current_user, get_db
from app.core.security import ForbiddenError, NotFoundError
from app.models.models import Project, Task, User
from app.schemas.schemas import TaskResponse, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["Tasks"])


async def _get_task_or_404(task_id: UUID, db: AsyncSession) -> Task:
    """Fetch a task by ID (with its project eagerly loaded) or raise 404."""
    result = await db.execute(
        select(Task)
        .where(Task.id == task_id)
        .options(selectinload(Task.project))
    )
    task = result.scalar_one_or_none()
    if task is None:
        raise NotFoundError()
    return task


@router.patch("/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: UUID,
    payload: TaskUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Partial update of any task field."""
    task = await _get_task_or_404(task_id, db)

    update_data = payload.model_dump(exclude_unset=True)
    if not update_data:
        return task

    for field, value in update_data.items():
        setattr(task, field, value)

    task.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a task — project owner only."""
    task = await _get_task_or_404(task_id, db)


    project = await db.get(Project, task.project_id)
    if project is None or project.owner_id != current_user.id:
        raise ForbiddenError()

    await db.delete(task)
    await db.commit()
