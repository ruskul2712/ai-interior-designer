from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.core.exceptions import BadRequestError
from app.core.security import hash_password, verify_password
from app.db.session import get_db
from app.models.user import User
from app.schemas.common import MessageResponse
from app.schemas.user import UserPasswordUpdate, UserResponse, UserUpdate
from app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_active_user)) -> User:
    return current_user


@router.put("/me", response_model=UserResponse)
def update_me(
    data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> User:
    return UserService(db).update(current_user, data)


@router.put("/me/password", response_model=MessageResponse)
def update_password(
    data: UserPasswordUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> MessageResponse:
    if not current_user.password_hash:
        raise BadRequestError("Account uses OAuth — set a password first")
    if not verify_password(data.current_password, current_user.password_hash):
        raise BadRequestError("Current password is incorrect")

    current_user.password_hash = hash_password(data.new_password)
    db.add(current_user)
    db.commit()
    return MessageResponse(message="Password updated successfully")


@router.delete("/me", response_model=MessageResponse)
def delete_me(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> MessageResponse:
    UserService(db).deactivate(current_user)
    return MessageResponse(message="Account deactivated successfully")
