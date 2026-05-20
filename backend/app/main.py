"""
FILE: backend/app/main.py
FastAPI app — startup, CORS, routers.
"""
import sys
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# ── Make ml/ importable from project root ────────────────────────────────────
_BACKEND_DIR  = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # backend/
_PROJECT_ROOT = os.path.dirname(_BACKEND_DIR)                                 # project root
if _PROJECT_ROOT not in sys.path:
    sys.path.insert(0, _PROJECT_ROOT)

from app.core.config   import settings
from app.core.database import create_tables
from app.api.routes    import auth, analysis, history, reports, admin


@asynccontextmanager
async def lifespan(app: FastAPI):
    # ── Startup ───────────────────────────────────────────────────────────────
    print("[Startup] Creating database tables...")
    try:
        create_tables()
    except Exception as e:
        print(f"[Startup] DB table creation failed: {e}")
        raise

    print("[Startup] Preloading ML models into memory...")
    try:
        from ml.src.predict import get_predictor
        get_predictor()
        print("[Startup] Ready ✓")
    except Exception as e:
        print(f"[Startup] ML model load warning: {e}")
        print("[Startup] Backend running without ML (API still available)")

    yield
    print("[Shutdown] Goodbye.")


def create_app() -> FastAPI:
    app = FastAPI(
        title       = settings.APP_NAME,
        description = "AI-powered cyberbullying and hate speech detection",
        version     = "1.0.0",
        lifespan    = lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins     = settings.CORS_ORIGINS,
        allow_credentials = True,
        allow_methods     = ["*"],
        allow_headers     = ["*"],
    )

    app.include_router(auth.router,     prefix="/auth",     tags=["Auth"])
    app.include_router(analysis.router, prefix="/analysis", tags=["Analysis"])
    app.include_router(history.router,  prefix="/history",  tags=["History"])
    app.include_router(reports.router,  prefix="/reports",  tags=["Reports"])
    app.include_router(admin.router,    prefix="/admin",     tags=["Admin"])

    @app.get("/", tags=["Health"])
    def root():
        return {"status": "ok", "message": "CyberGuard AI API v1.0"}

    @app.get("/health", tags=["Health"])
    def health():
        return {"status": "healthy"}

    return app


app = create_app()