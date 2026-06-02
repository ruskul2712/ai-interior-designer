from __future__ import annotations

import math
import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.core.exceptions import BadRequestError, NotFoundError
from app.db.session import get_db
from app.models.user import User
from app.schemas.common import MessageResponse, PaginatedResponse
from app.schemas.generation import (
    GenerationCreate,
    GenerationListItem,
    GenerationResponse,
    GenerationResultResponse,
)
from app.services.generation_service import GenerationService
from app.workers.tasks import generate_design

router = APIRouter(tags=["generations"])


# ─── Project scoped ──────────────────────────────────────────────────────────

@router.post("/projects/{project_id}/generate", response_model=GenerationResponse, status_code=202)
def start_generation(
    project_id: uuid.UUID,
    data: GenerationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> GenerationResponse:
    from app.services.project_service import ProjectService

    ProjectService(db).get_by_id(project_id, current_user.id)

    generation = GenerationService(db).create(project_id, current_user, data)

    task = generate_design.apply_async(args=[str(generation.id)])
    generation.task_id = task.id
    db.add(generation)
    db.commit()
    db.refresh(generation)

    return GenerationResponse.model_validate(generation)


@router.get(
    "/projects/{project_id}/generations",
    response_model=PaginatedResponse[GenerationListItem],
)
def list_project_generations(
    project_id: uuid.UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> PaginatedResponse[GenerationListItem]:
    items, total = GenerationService(db).list_for_project(
        project_id, current_user.id, page, per_page
    )
    return PaginatedResponse(
        items=[GenerationListItem.from_orm(g) for g in items],
        total=total,
        page=page,
        per_page=per_page,
        pages=math.ceil(total / per_page) if total else 0,
    )


# ─── Individual generation ───────────────────────────────────────────────────

@router.get("/generations/{generation_id}", response_model=GenerationResponse)
def get_generation(
    generation_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> GenerationResponse:
    gen = GenerationService(db).get_by_id(generation_id, current_user.id)
    return GenerationResponse.model_validate(gen)


@router.post(
    "/generations/{generation_id}/results/{result_id}/favorite",
    response_model=GenerationResultResponse,
)
def toggle_favorite(
    generation_id: uuid.UUID,
    result_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> GenerationResultResponse:
    result = GenerationService(db).toggle_favorite(
        generation_id, result_id, current_user.id
    )
    return GenerationResultResponse.model_validate(result)


# ─── Gallery (all user generations) ─────────────────────────────────────────

@router.get("/gallery", response_model=PaginatedResponse[GenerationListItem])
def get_gallery(
    page: int = Query(1, ge=1),
    per_page: int = Query(40, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> PaginatedResponse[GenerationListItem]:
    items, total = GenerationService(db).list_for_user(current_user.id, page, per_page)
    return PaginatedResponse(
        items=[GenerationListItem.from_orm(g) for g in items],
        total=total,
        page=page,
        per_page=per_page,
        pages=math.ceil(total / per_page) if total else 0,
    )
