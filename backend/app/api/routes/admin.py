"""
CyberGuard AI — Admin Routes
Place at: backend/app/api/routes/admin.py
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.api.deps import get_db, get_current_superuser
from app.models.user import User
from app.schemas.user import UserOut, UserUpdate

router = APIRouter()


@router.get("/users", response_model=List[UserOut], summary="List all users (admin only)")
def list_users(
    db: Session       = Depends(get_db),
    _admin: User      = Depends(get_current_superuser),
):
    return db.query(User).order_by(User.created_at.desc()).all()


@router.patch("/users/{user_id}", response_model=UserOut, summary="Update a user (admin only)")
def update_user(
    user_id: int,
    update: UserUpdate,
    db: Session  = Depends(get_db),
    _admin: User = Depends(get_current_superuser),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if update.is_active    is not None: user.is_active    = update.is_active
    if update.is_superuser is not None: user.is_superuser = update.is_superuser
    if update.username     is not None: user.username     = update.username

    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}", status_code=204, summary="Delete a user (admin only)")
def delete_user(
    user_id: int,
    db: Session  = Depends(get_db),
    admin: User  = Depends(get_current_superuser),
):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    db.delete(user)
    db.commit()