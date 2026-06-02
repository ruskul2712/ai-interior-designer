from __future__ import annotations

import math
import uuid

from fastapi import APIRouter, Depends, File, Query, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.core.exceptions import BadRequestError
from app.db.session import get_db
from app.models.user import User
from app.schemas.common import MessageResponse, PaginatedResponse
from app.schemas.project import (
    ProjectCreate,
    ProjectListResponse,
    ProjectResponse,
    ProjectUpdate,
    ProjectImageResponse,
)
from app.services.project_service import ProjectService
from app.services.storage_service import ALLOWED_CONTENT_TYPES

router = APIRouter(prefix="/projects", tags=["projects"])

MAX_IMAGES_PER_PROJECT = 10


@router.get("", response_model=PaginatedResponse[ProjectListResponse])
def list_projects(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    include_archived: bool = Query(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> PaginatedResponse[ProjectListResponse]:
    service = ProjectService(db)
    items, total = service.get_all(current_user.id, include_archived, page, per_page)
    return PaginatedResponse(
        items=[
            ProjectListResponse(
                id=p.id,
                name=p.name,
                room_type=p.room_type,
                thumbnail_url=p.thumbnail_url,
                image_count=len(p.images),
                is_archived=p.is_archived,
                created_at=p.created_at,
                updated_at=p.updated_at,
            )
            for p in items
        ],
        total=total,
        page=page,
        per_page=per_page,
        pages=math.ceil(total / per_page) if total else 0,
    )


@router.post("", response_model=ProjectResponse, status_code=201)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ProjectResponse:
    project = ProjectService(db).create(current_user.id, data)
    return ProjectResponse.from_orm_with_counts(project)


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ProjectResponse:
    project = ProjectService(db).get_by_id(project_id, current_user.id)
    return ProjectResponse.from_orm_with_counts(project)


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: uuid.UUID,
    data: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ProjectResponse:
    project = ProjectService(db).update(project_id, current_user.id, data)
    return ProjectResponse.from_orm_with_counts(project)


@router.delete("/{project_id}", response_model=MessageResponse)
def delete_project(
    project_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> MessageResponse:
    ProjectService(db).delete(project_id, current_user.id)
    return MessageResponse(message="Project deleted successfully")


@router.post("/{project_id}/images", response_model=ProjectImageResponse, status_code=201)
async def upload_image(
    project_id: uuid.UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ProjectImageResponse:
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise BadRequestError(
            f"Unsupported file type: {file.content_type}. Allowed: JPEG, PNG, WebP"
        )

    service = ProjectService(db)
    project = service.get_by_id(project_id, current_user.id)
    if len(project.images) >= MAX_IMAGES_PER_PROJECT:
        raise BadRequestError(
            f"Maximum {MAX_IMAGES_PER_PROJECT} images per project allowed"
        )

    file_bytes = await file.read()
    image = service.add_image(
        project_id=project_id,
        user_id=current_user.id,
        file_bytes=file_bytes,
        content_type=file.content_type,
        original_filename=file.filename,
    )
    return ProjectImageResponse.model_validate(image)


@router.delete("/{project_id}/images/{image_id}", response_model=MessageResponse)
def delete_image(
    project_id: uuid.UUID,
    image_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> MessageResponse:
    ProjectService(db).delete_image(project_id, image_id, current_user.id)
    return MessageResponse(message="Image deleted successfully")
