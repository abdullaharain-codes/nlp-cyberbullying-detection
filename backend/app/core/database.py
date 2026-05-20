"""
FILE: backend/app/core/database.py
Sync SQLAlchemy engine + session factory + Base.
Uses pymysql (sync) — compatible with all route handlers.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.core.config import settings


# ── Engine ────────────────────────────────────────────────────────────────────
engine = create_engine(
    settings.DATABASE_URL,
    echo          = settings.DEBUG,
    pool_pre_ping = True,      # auto-reconnect on dropped connections
    pool_size     = 10,
    max_overflow  = 20,
    pool_recycle  = 3600,      # recycle connections every hour
)

# ── Session factory ───────────────────────────────────────────────────────────
SessionLocal = sessionmaker(
    bind            = engine,
    autocommit      = False,
    autoflush       = False,
    expire_on_commit= False,
)


# ── Declarative base ──────────────────────────────────────────────────────────
class Base(DeclarativeBase):
    pass


# ── Helpers ───────────────────────────────────────────────────────────────────
def create_tables():
    """Create all tables. Called once at startup."""
    from app.models import user, detection, report  # noqa — registers models
    Base.metadata.create_all(bind=engine)
    print("[DB] Tables OK ✓")


def get_db():
    """FastAPI dependency — yields a DB session."""
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()