"""
CyberGuard AI — Report ORM Model
Place at: backend/app/models/report.py
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class Report(Base):
    __tablename__ = "reports"

    id          = Column(Integer, primary_key=True, index=True)
    user_id     = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    title       = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    report_type = Column(String(50), default="summary")   # summary | detailed | audit
    created_at  = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship
    user        = relationship("User", back_populates="reports")

    def __repr__(self):
        return f"<Report id={self.id} title={self.title!r}>"