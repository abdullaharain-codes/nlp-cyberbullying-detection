"""
CyberGuard AI — Analysis Schemas
Place at: backend/app/schemas/analysis.py
"""

from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import datetime


class AnalysisRequest(BaseModel):
    text: str
    model_preference: Optional[str] = "distilbert"   # "distilbert" | "ensemble"

    model_config = {"protected_namespaces": ()}

    @field_validator("text")
    @classmethod
    def text_not_empty(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("Text cannot be empty")
        if len(v) > 5000:
            raise ValueError("Text too long (max 5000 characters)")
        return v


class TokenScore(BaseModel):
    token: str
    score: float


class AnalysisResponse(BaseModel):
    id:                     Optional[int]          = None
    label:                  str
    confidence:             float
    model_used:             str
    text_preview:           Optional[str]          = None
    token_scores:           Optional[List[TokenScore]] = None
    distilbert_confidence:  Optional[float]        = None
    ensemble_confidence:    Optional[float]        = None
    language:               Optional[str]          = "en"
    created_at:             Optional[datetime]     = None

    model_config = {"from_attributes": True, "protected_namespaces": ()}


class HistoryItem(BaseModel):
    id:           int
    text_preview: Optional[str]  = None
    label:        str
    confidence:   float
    model_used:   Optional[str]  = None
    created_at:   Optional[datetime] = None

    model_config = {"from_attributes": True, "protected_namespaces": ()}


class HistoryListResponse(BaseModel):
    items: List[HistoryItem]
    total: int
    page:  int
    limit: int