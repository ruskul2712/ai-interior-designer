from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.models.user import User
from app.schemas.chat import ChatMessageCreate, ChatSendResponse, ChatSessionResponse
from app.services.chat_service import ChatService
from app.services.project_service import ProjectService

router = APIRouter(tags=["chat"])


@router.get("/projects/{project_id}/chat", response_model=ChatSessionResponse)
def get_chat_session(
    project_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ChatSessionResponse:
    ProjectService(db).get_by_id(project_id, current_user.id)

    chat_svc = ChatService(db)
    session = chat_svc.get_session_with_messages(project_id, current_user.id)

    if not session:
        # Return an empty session structure without persisting yet
        from datetime import datetime, timezone
        return ChatSessionResponse(
            id=uuid.uuid4(),
            messages=[],
            created_at=datetime.now(timezone.utc),
        )

    return ChatSessionResponse.model_validate(session)


@router.post("/projects/{project_id}/chat", response_model=ChatSendResponse)
def send_chat_message(
    project_id: uuid.UUID,
    data: ChatMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ChatSendResponse:
    project = ProjectService(db).get_by_id(project_id, current_user.id)

    user_msg, assistant_msg = ChatService(db).send_message(
        project=project,
        user_id=current_user.id,
        content=data.content,
    )

    return ChatSendResponse(
        user_message=user_msg,  # type: ignore[arg-type]
        assistant_message=assistant_msg,  # type: ignore[arg-type]
    )


@router.delete("/projects/{project_id}/chat", status_code=204)
def clear_chat_session(
    project_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> None:
    ProjectService(db).get_by_id(project_id, current_user.id)

    session = ChatService(db).get_session_with_messages(project_id, current_user.id)
    if session:
        db.delete(session)
        db.commit()
