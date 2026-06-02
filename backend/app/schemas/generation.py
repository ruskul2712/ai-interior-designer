from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from app.models.generation import BudgetRange, DesignStyle, GenerationStatus


class GenerationCreate(BaseModel):
    style: DesignStyle = DesignStyle.MODERN
    budget: BudgetRange = BudgetRange.MEDIUM
    color_palette: str | None = Field(default=None, max_length=100)
    custom_prompt: str | None = Field(default=None, max_length=500)


class GenerationResultResponse(BaseModel):
    id: uuid.UUID
    url: str
    variant_index: int
    is_favorite: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class GenerationResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    style: DesignStyle
    budget: BudgetRange
    color_palette: str | None = None
    custom_prompt: str | None = None
    status: GenerationStatus
    error_message: str | None = None
    results: list[GenerationResultResponse] = []
    created_at: datetime
    completed_at: datetime | None = None

    model_config = {"from_attributes": True}


class GenerationListItem(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    style: DesignStyle
    budget: BudgetRange
    status: GenerationStatus
    result_count: int = 0
    thumbnail_url: str | None = None
    created_at: datetime
    completed_at: datetime | None = None

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm(cls, gen) -> "GenerationListItem":
        results = gen.results or []
        thumbnail = results[0].url if results else None
        return cls(
            id=gen.id,
            project_id=gen.project_id,
            style=gen.style,
            budget=gen.budget,
            status=gen.status,
            result_count=len(results),
            thumbnail_url=thumbnail,
            created_at=gen.created_at,
            completed_at=gen.completed_at,
        )
