"""
CyberGuard AI — History Routes
Place at: backend/app/api/routes/history.py
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Optional

from app.api.deps import get_db, get_current_active_user
from app.models.user import User
from app.models.detection import Detection
from app.schemas.analysis import HistoryItem, HistoryListResponse

router = APIRouter()


@router.get("/", response_model=HistoryListResponse, summary="Get detection history")
def get_history(
    page:   int            = Query(1, ge=1),
    limit:  int            = Query(10, ge=1, le=100),
    filter: Optional[str]  = Query(None, description="Filter by label name"),
    db: Session            = Depends(get_db),
    current_user: User     = Depends(get_current_active_user),
):
    q = db.query(Detection).filter(Detection.user_id == current_user.id)

    if filter and filter != "all":
        q = q.filter(Detection.label == filter)

    total = q.count()
    items = (
        q.order_by(Detection.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return HistoryListResponse(
        items=[HistoryItem.model_validate(i) for i in items],
        total=total,
        page=page,
        limit=limit,
    )


@router.get("/{detection_id}", response_model=HistoryItem, summary="Get a single detection")
def get_detection(
    detection_id: int,
    db: Session       = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    item = (
        db.query(Detection)
        .filter(Detection.id == detection_id, Detection.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Detection not found")
    return item


@router.delete("/{detection_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a detection")
def delete_detection(
    detection_id: int,
    db: Session       = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    item = (
        db.query(Detection)
        .filter(Detection.id == detection_id, Detection.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Detection not found")
    db.delete(item)
    db.commit()