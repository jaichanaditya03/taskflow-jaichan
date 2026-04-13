"""
Project routes: CRUD, nested task listing / creation, and statistics.
"""

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func as sa_func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_current_user, get_db
from app.core.security import ForbiddenError, NotFoundError
from app.models.models import Project, Task, TaskStatus, User
from app.schemas.schemas import (
    AssigneeStats,
    ProjectCreate,
    ProjectDetailResponse,
    ProjectResponse,
    ProjectStats,
    ProjectUpdate,
    TaskCreate,
    TaskResponse,
)

router = APIRouter(prefix="/projects", tags=["Projects"])




async def _get_project_or_404(project_id: UUID, db: AsyncSession) -> Project:
    """Fetch a project by ID or raise 404."""
    project = await db.get(Project, project_id)
    if project is None:
        raise NotFoundError()
    return project


def _assert_owner(project: Project, user: User) -> None:
    """Raise 403 if the user is not the project owner."""
    if project.owner_id != user.id:
        raise ForbiddenError()




@router.get("/", response_model=list[ProjectResponse])
async def list_projects(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List projects the user owns or has tasks assigned in."""
    stmt = (
        select(Project)
        .outerjoin(Task, Task.project_id == Project.id)
        .where(
            or_(
                Project.owner_id == current_user.id,
                Task.assignee_id == current_user.id,
            )
        )
        .distinct()
        .order_by(Project.created_at.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=ProjectResponse)
async def create_project(
    payload: ProjectCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new project owned by the current user."""
    project = Project(
        name=payload.name,
        description=payload.description,
        owner_id=current_user.id,
    )
    db.add(project)
    await db.commit()
    await db.refresh(project)
    return project


@router.get("/{project_id}", response_model=ProjectDetailResponse)
async def get_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return a project with all its tasks."""
    result = await db.execute(
        select(Project)
        .where(Project.id == project_id)
        .options(selectinload(Project.tasks))
    )
    project = result.scalar_one_or_none()
    if project is None:
        raise NotFoundError()
    return project


@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: UUID,
    payload: ProjectUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Partial update — owner only."""
    project = await _get_project_or_404(project_id, db)
    _assert_owner(project, current_user)

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(project, field, value)

    await db.commit()
    await db.refresh(project)
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a project and cascade-delete its tasks — owner only."""
    project = await _get_project_or_404(project_id, db)
    _assert_owner(project, current_user)

    await db.delete(project)
    await db.commit()




@router.get("/{project_id}/stats", response_model=ProjectStats)
async def project_stats(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Aggregate task counts by status and by assignee."""
    await _get_project_or_404(project_id, db)

    # by_status
    status_rows = await db.execute(
        select(Task.status, sa_func.count(Task.id))
        .where(Task.project_id == project_id)
        .group_by(Task.status)
    )
    status_map = {row[0].value: row[1] for row in status_rows.all()}
    by_status = {s.value: status_map.get(s.value, 0) for s in TaskStatus}

    # by_assignee
    assignee_rows = await db.execute(
        select(User.id, User.name, sa_func.count(Task.id))
        .join(Task, Task.assignee_id == User.id)
        .where(Task.project_id == project_id)
        .group_by(User.id, User.name)
    )
    by_assignee = {
        str(uid): AssigneeStats(name=name, count=count)
        for uid, name, count in assignee_rows.all()
    }

    return ProjectStats(by_status=by_status, by_assignee=by_assignee)




@router.get("/{project_id}/tasks", response_model=list[TaskResponse])
async def list_project_tasks(
    project_id: UUID,
    status: TaskStatus | None = Query(None),
    assignee: UUID | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List tasks for a project with optional status / assignee filters."""
    await _get_project_or_404(project_id, db)

    stmt = select(Task).where(Task.project_id == project_id)
    if status is not None:
        stmt = stmt.where(Task.status == status)
    if assignee is not None:
        stmt = stmt.where(Task.assignee_id == assignee)
    stmt = stmt.order_by(Task.created_at.desc())

    result = await db.execute(stmt)
    return result.scalars().all()


@router.post(
    "/{project_id}/tasks",
    status_code=status.HTTP_201_CREATED,
    response_model=TaskResponse,
)
async def create_task(
    project_id: UUID,
    payload: TaskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a task within a project."""
    await _get_project_or_404(project_id, db)

    now = datetime.now(timezone.utc)
    task = Task(
        title=payload.title,
        description=payload.description,
        status=payload.status,
        priority=payload.priority,
        project_id=project_id,
        assignee_id=payload.assignee_id,
        due_date=payload.due_date,
        created_at=now,
        updated_at=now,
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task
