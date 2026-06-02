from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from app.models.project import Project
    from app.models.user import User


class DesignStyle(str, enum.Enum):
    MODERN = "modern"
    SCANDINAVIAN = "scandinavian"
    LOFT = "loft"
    CLASSIC = "classic"
    MINIMALIST = "minimalist"
    BOHEMIAN = "bohemian"
    INDUSTRIAL = "industrial"
    ART_DECO = "art_deco"
    OTHER = "other"


class BudgetRange(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    LUXURY = "luxury"


class GenerationStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class Generation(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "generations"

    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    style: Mapped[DesignStyle] = mapped_column(
        Enum(DesignStyle), default=DesignStyle.MODERN, nullable=False
    )
    budget: Mapped[BudgetRange] = mapped_column(
        Enum(BudgetRange), default=BudgetRange.MEDIUM, nullable=False
    )
    color_palette: Mapped[str | None] = mapped_column(String(255), nullable=True)
    custom_prompt: Mapped[str | None] = mapped_column(Text, nullable=True)

    status: Mapped[GenerationStatus] = mapped_column(
        Enum(GenerationStatus), default=GenerationStatus.PENDING, nullable=False
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    task_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    project: Mapped[Project] = relationship("Project", back_populates="generations")
    results: Mapped[list[GenerationResult]] = relationship(
        "GenerationResult",
        back_populates="generation",
        cascade="all, delete-orphan",
        order_by="GenerationResult.variant_index",
    )

    def __repr__(self) -> str:
        return f"<Generation id={self.id} status={self.status}>"


class GenerationResult(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "generation_results"

    generation_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("generations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    storage_key: Mapped[str] = mapped_column(String(1024), nullable=False)
    url: Mapped[str] = mapped_column(String(2048), nullable=False)
    variant_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_favorite: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    generation: Mapped[Generation] = relationship(
        "Generation", back_populates="results"
    )
