"""
FILE: backend/app/schemas/report.py
"""
from pydantic  import BaseModel
from typing    import Optional, Dict
from datetime  import datetime


class ReportCreate(BaseModel):
    reported_text : str
    reason        : str
    detection_id  : Optional[int] = None


class ReportOut(BaseModel):
    id            : int
    reported_text : str
    reason        : str
    status        : str
    admin_note    : Optional[str]
    created_at    : datetime

    model_config = {"from_attributes": True}


class UpdateReportStatus(BaseModel):
    status     : str
    admin_note : Optional[str] = None


class AdminStats(BaseModel):
    total_users        : int
    total_detections   : int
    total_toxic        : int
    total_reports      : int
    toxic_percentage   : float
    detections_today   : int
    label_distribution : Dict[str, int]