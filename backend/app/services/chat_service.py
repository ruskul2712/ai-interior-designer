from __future__ import annotations

import uuid

import structlog
from sqlalchemy.orm import Session, selectinload

from app.models.chat import ChatMessage, ChatSession, MessageRole
from app.models.project import Project
from app.services.ai_service import AIService

logger = structlog.get_logger()

MAX_HISTORY_MESSAGES = 20


class ChatService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_or_create_session(
        self, project_id: uuid.UUID, user_id: uuid.UUID
    ) -> ChatSession:
        session = (
            self.db.query(ChatSession)
            .filter_by(project_id=project_id, user_id=user_id)
            .first()
        )
        if not session:
            session = ChatSession(project_id=project_id, user_id=user_id)
            self.db.add(session)
            self.db.commit()
            self.db.refresh(session)
        return session

    def get_session_with_messages(
        self, project_id: uuid.UUID, user_id: uuid.UUID
    ) -> ChatSession | None:
        return (
            self.db.query(ChatSession)
            .options(selectinload(ChatSession.messages))
            .filter_by(project_id=project_id, user_id=user_id)
            .first()
        )

    def send_message(
        self,
        project: Project,
        user_id: uuid.UUID,
        content: str,
    ) -> tuple[ChatMessage, ChatMessage]:
        session = self.get_or_create_session(project.id, user_id)

        # Load recent history
        history_rows = (
            self.db.query(ChatMessage)
            .filter_by(session_id=session.id)
            .order_by(ChatMessage.created_at.desc())
            .limit(MAX_HISTORY_MESSAGES)
            .all()
        )
        history = [
            {"role": msg.role.value, "content": msg.content}
            for msg in reversed(history_rows)
        ]

        # First image URL for vision context (only on first message)
        image_url: str | None = None
        is_first = len(history_rows) == 0
        if is_first and project.images:
            image_url = project.images[0].url

        # Save user message
        user_msg = ChatMessage(
            session_id=session.id,
            role=MessageRole.USER,
            content=content,
        )
        self.db.add(user_msg)
        self.db.flush()

        # Call AI
        ai = AIService()
        reply, tokens = ai.chat_with_consultant(
            project_name=project.name,
            room_type=project.room_type.value,
            project_description=project.description,
            history=history,
            new_message=content,
            image_url=image_url,
            is_first_message=is_first,
        )

        # Save assistant message
        assistant_msg = ChatMessage(
            session_id=session.id,
            role=MessageRole.ASSISTANT,
            content=reply,
            tokens_used=tokens,
        )
        self.db.add(assistant_msg)
        self.db.commit()
        self.db.refresh(user_msg)
        self.db.refresh(assistant_msg)

        logger.info(
            "Chat message processed",
            project_id=str(project.id),
            tokens=tokens,
        )
        return user_msg, assistant_msg
