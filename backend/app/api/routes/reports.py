"""
CyberGuard AI — Reports Routes
Place at: backend/app/api/routes/reports.py
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from pydantic import BaseModel
from typing import Optional

from app.api.deps import get_db, get_current_active_user
from app.models.user import User
from app.models.report import Report

router = APIRouter()


# ── Schemas (inline to keep it self-contained) ────────────────────────────────
class ReportCreate(BaseModel):
    title:       str
    description: Optional[str] = None
    report_type: Optional[str] = "summary"


class ReportOut(BaseModel):
    id:          int
    title:       str
    description: Optional[str] = None
    report_type: Optional[str] = None
    created_at:  Optional[datetime] = None

    model_config = {"from_attributes": True}


# ── Endpoints ─────────────────────────────────────────────────────────────────
@router.get("/", response_model=List[ReportOut], summary="List all reports for current user")
def list_reports(
    db: Session       = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    return (
        db.query(Report)
        .filter(Report.user_id == current_user.id)
        .order_by(Report.created_at.desc())
        .all()
    )


@router.post(
    "/",
    response_model=ReportOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new report",
)
def create_report(
    report_in: ReportCreate,
    db: Session       = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    report = Report(
        user_id=current_user.id,
        title=report_in.title,
        description=report_in.description,
        report_type=report_in.report_type or "summary",
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report