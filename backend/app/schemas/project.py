from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from app.models.project import RoomType


class ProjectImageResponse(BaseModel):
    id: uuid.UUID
    url: str
    original_filename: str | None = None
    is_original: bool
    order: int
    width: int | None = None
    height: int | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = None
    room_type: RoomType = RoomType.OTHER


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    room_type: RoomType | None = None


class ProjectResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    description: str | None = None
    room_type: RoomType
    thumbnail_url: str | None = None
    is_archived: bool
    images: list[ProjectImageResponse] = []
    image_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_with_counts(cls, project) -> "ProjectResponse":
        obj = cls.model_validate(project)
        obj.image_count = len(project.images)
        return obj


class ProjectListResponse(BaseModel):
    id: uuid.UUID
    name: str
    room_type: RoomType
    thumbnail_url: str | None = None
    image_count: int
    is_archived: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
