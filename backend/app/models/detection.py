"""
CyberGuard AI — Detection ORM Model
Place at: backend/app/models/detection.py
"""

from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class Detection(Base):
    __tablename__ = "detections"

    id           = Column(Integer, primary_key=True, index=True)
    user_id      = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Input
    text         = Column(Text, nullable=False)
    text_preview = Column(String(200))          # first 200 chars for list views

    # Prediction
    label        = Column(String(50), nullable=False, index=True)
    confidence   = Column(Float, nullable=False)
    model_used   = Column(String(50), default="distilbert")

    # Optional richer output
    token_scores                = Column(JSON, nullable=True)   # list of {token, score}
    distilbert_confidence       = Column(Float, nullable=True)
    ensemble_confidence         = Column(Float, nullable=True)
    language                    = Column(String(10), default="en")

    created_at   = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # Relationship
    user         = relationship("User", back_populates="detections")

    def __repr__(self):
        return f"<Detection id={self.id} label={self.label!r} conf={self.confidence:.2f}>"