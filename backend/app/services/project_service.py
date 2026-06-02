from __future__ import annotations

import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, NotFoundError
from app.models.project import Project, ProjectImage
from app.schemas.project import ProjectCreate, ProjectUpdate
from app.services.storage_service import StorageService


class ProjectService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_all(
        self,
        user_id: uuid.UUID,
        include_archived: bool = False,
        page: int = 1,
        per_page: int = 20,
    ) -> tuple[list[Project], int]:
        query = self.db.query(Project).filter(Project.user_id == user_id)
        if not include_archived:
            query = query.filter(Project.is_archived == False)  # noqa: E712
        query = query.order_by(Project.updated_at.desc())

        total = query.count()
        items = query.offset((page - 1) * per_page).limit(per_page).all()
        return items, total

    def get_by_id(self, project_id: uuid.UUID, user_id: uuid.UUID) -> Project:
        project = (
            self.db.query(Project)
            .filter(Project.id == project_id)
            .first()
        )
        if not project:
            raise NotFoundError("Project not found")
        if project.user_id != user_id:
            raise ForbiddenError("Access denied")
        return project

    def create(self, user_id: uuid.UUID, data: ProjectCreate) -> Project:
        project = Project(
            user_id=user_id,
            name=data.name,
            description=data.description,
            room_type=data.room_type,
        )
        self.db.add(project)
        self.db.commit()
        self.db.refresh(project)
        return project

    def update(
        self, project_id: uuid.UUID, user_id: uuid.UUID, data: ProjectUpdate
    ) -> Project:
        project = self.get_by_id(project_id, user_id)
        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(project, field, value)
        self.db.add(project)
        self.db.commit()
        self.db.refresh(project)
        return project

    def archive(self, project_id: uuid.UUID, user_id: uuid.UUID) -> Project:
        project = self.get_by_id(project_id, user_id)
        project.is_archived = True
        self.db.add(project)
        self.db.commit()
        self.db.refresh(project)
        return project

    def delete(self, project_id: uuid.UUID, user_id: uuid.UUID) -> None:
        project = self.get_by_id(project_id, user_id)
        storage = StorageService()
        for image in project.images:
            storage.delete(image.storage_key)
        self.db.delete(project)
        self.db.commit()

    def add_image(
        self,
        project_id: uuid.UUID,
        user_id: uuid.UUID,
        file_bytes: bytes,
        content_type: str,
        original_filename: str | None,
    ) -> ProjectImage:
        project = self.get_by_id(project_id, user_id)

        storage = StorageService()
        storage_key, url, width, height = storage.upload_image(
            file_bytes=file_bytes,
            content_type=content_type,
            folder=f"projects/{project_id}",
            original_filename=original_filename,
        )

        current_max = (
            self.db.query(ProjectImage)
            .filter(ProjectImage.project_id == project_id)
            .count()
        )

        image = ProjectImage(
            project_id=project_id,
            storage_key=storage_key,
            url=url,
            original_filename=original_filename,
            is_original=True,
            order=current_max,
            file_size=len(file_bytes),
            width=width,
            height=height,
        )
        self.db.add(image)

        if not project.thumbnail_url:
            project.thumbnail_url = url
            self.db.add(project)

        self.db.commit()
        self.db.refresh(image)
        return image

    def delete_image(
        self,
        project_id: uuid.UUID,
        image_id: uuid.UUID,
        user_id: uuid.UUID,
    ) -> None:
        project = self.get_by_id(project_id, user_id)
        image = (
            self.db.query(ProjectImage)
            .filter(
                ProjectImage.id == image_id,
                ProjectImage.project_id == project_id,
            )
            .first()
        )
        if not image:
            raise NotFoundError("Image not found")

        StorageService().delete(image.storage_key)
        self.db.delete(image)

        if project.thumbnail_url == image.url:
            remaining = (
                self.db.query(ProjectImage)
                .filter(ProjectImage.project_id == project_id, ProjectImage.id != image_id)
                .order_by(ProjectImage.order)
                .first()
            )
            project.thumbnail_url = remaining.url if remaining else None
            self.db.add(project)

        self.db.commit()
