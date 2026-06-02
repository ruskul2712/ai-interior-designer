from __future__ import annotations

import math
import uuid
from datetime import datetime, timezone

import structlog
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.models.generation import Generation, GenerationResult, GenerationStatus
from app.models.subscription import Plan, SubscriptionStatus
from app.models.usage import UsageLimit
from app.models.user import User
from app.schemas.generation import GenerationCreate

logger = structlog.get_logger()


class GenerationService:
    def __init__(self, db: Session) -> None:
        self.db = db

    # ─── Queries ─────────────────────────────────────────────────────────────

    def get_by_id(self, generation_id: uuid.UUID, user_id: uuid.UUID) -> Generation:
        gen = (
            self.db.query(Generation)
            .filter(Generation.id == generation_id)
            .first()
        )
        if not gen:
            raise NotFoundError("Generation not found")
        if gen.user_id != user_id:
            raise ForbiddenError("Access denied")
        return gen

    def list_for_project(
        self,
        project_id: uuid.UUID,
        user_id: uuid.UUID,
        page: int = 1,
        per_page: int = 20,
    ) -> tuple[list[Generation], int]:
        query = (
            self.db.query(Generation)
            .filter(
                Generation.project_id == project_id,
                Generation.user_id == user_id,
            )
            .order_by(Generation.created_at.desc())
        )
        total = query.count()
        items = query.offset((page - 1) * per_page).limit(per_page).all()
        return items, total

    def list_for_user(
        self,
        user_id: uuid.UUID,
        page: int = 1,
        per_page: int = 40,
    ) -> tuple[list[Generation], int]:
        query = (
            self.db.query(Generation)
            .filter(
                Generation.user_id == user_id,
                Generation.status == GenerationStatus.COMPLETED,
            )
            .order_by(Generation.completed_at.desc())
        )
        total = query.count()
        items = query.offset((page - 1) * per_page).limit(per_page).all()
        return items, total

    # ─── Commands ────────────────────────────────────────────────────────────

    def create(
        self,
        project_id: uuid.UUID,
        user: User,
        data: GenerationCreate,
    ) -> Generation:
        self._check_usage_limit(user)

        generation = Generation(
            project_id=project_id,
            user_id=user.id,
            style=data.style,
            budget=data.budget,
            color_palette=data.color_palette,
            custom_prompt=data.custom_prompt,
            status=GenerationStatus.PENDING,
        )
        self.db.add(generation)
        self.db.commit()
        self.db.refresh(generation)
        return generation

    def mark_processing(self, generation_id: uuid.UUID) -> Generation:
        gen = self.db.query(Generation).filter(Generation.id == generation_id).first()
        if not gen:
            raise NotFoundError("Generation not found")
        gen.status = GenerationStatus.PROCESSING
        self.db.add(gen)
        self.db.commit()
        return gen

    def mark_completed(
        self,
        generation_id: uuid.UUID,
        results: list[tuple[str, str]],
    ) -> Generation:
        """results: list of (storage_key, url) tuples."""
        gen = self.db.query(Generation).filter(Generation.id == generation_id).first()
        if not gen:
            raise NotFoundError("Generation not found")

        for i, (storage_key, url) in enumerate(results):
            result = GenerationResult(
                generation_id=gen.id,
                storage_key=storage_key,
                url=url,
                variant_index=i,
            )
            self.db.add(result)

        gen.status = GenerationStatus.COMPLETED
        gen.completed_at = datetime.now(timezone.utc)
        self.db.add(gen)

        usage = (
            self.db.query(UsageLimit)
            .filter(UsageLimit.user_id == gen.user_id)
            .first()
        )
        if usage:
            usage.generation_count += 1
            self.db.add(usage)

        self.db.commit()
        self.db.refresh(gen)
        return gen

    def mark_failed(self, generation_id: uuid.UUID, error: str) -> None:
        gen = self.db.query(Generation).filter(Generation.id == generation_id).first()
        if gen:
            gen.status = GenerationStatus.FAILED
            gen.error_message = error[:1000]
            self.db.add(gen)
            self.db.commit()

    def toggle_favorite(
        self, generation_id: uuid.UUID, result_id: uuid.UUID, user_id: uuid.UUID
    ) -> GenerationResult:
        gen = self.get_by_id(generation_id, user_id)
        result = (
            self.db.query(GenerationResult)
            .filter(
                GenerationResult.id == result_id,
                GenerationResult.generation_id == gen.id,
            )
            .first()
        )
        if not result:
            raise NotFoundError("Generation result not found")
        result.is_favorite = not result.is_favorite
        self.db.add(result)
        self.db.commit()
        self.db.refresh(result)
        return result

    # ─── Private ─────────────────────────────────────────────────────────────

    def _check_usage_limit(self, user: User) -> None:
        sub = user.subscription
        if sub and sub.plan == Plan.PRO and sub.status == SubscriptionStatus.ACTIVE:
            return

        usage = (
            self.db.query(UsageLimit)
            .filter(UsageLimit.user_id == user.id)
            .first()
        )
        count = usage.generation_count if usage else 0
        if count >= settings.FREE_GENERATIONS_LIMIT:
            raise ForbiddenError(
                f"Free plan limit reached ({settings.FREE_GENERATIONS_LIMIT} generations). "
                f"Upgrade to Pro for unlimited generations."
            )
