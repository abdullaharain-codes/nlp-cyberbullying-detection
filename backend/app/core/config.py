"""
FILE: backend/app/core/config.py
Loads settings from .env — uses absolute path so it works
regardless of which directory uvicorn is started from.
"""
import os
from pydantic_settings import BaseSettings
from typing import List

# Walk up from this file to find the .env
# This file is at: backend/app/core/config.py
# .env is at:      backend/.env
_HERE    = os.path.dirname(os.path.abspath(__file__))   # backend/app/core/
_APP_DIR = os.path.dirname(_HERE)                        # backend/app/
_BACKEND = os.path.dirname(_APP_DIR)                     # backend/
_ENV_FILE = os.path.join(_BACKEND, ".env")               # backend/.env


class Settings(BaseSettings):
    # App
    APP_NAME : str  = "CyberGuard AI"
    DEBUG    : bool = False

    # Database
    DATABASE_URL : str = "mysql+pymysql://root:password@localhost:3306/cyberbullying_db"

    # JWT
    SECRET_KEY                  : str = "change-this-in-production"
    ALGORITHM                   : str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES : int = 1440  # 24 hours

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]

    # ML
    USE_DISTILBERT : bool = True

    model_config = {
        "env_file"             : _ENV_FILE,
        "env_file_encoding"    : "utf-8",
        "extra"                : "ignore",
        "protected_namespaces" : (),   # silences model_* warnings
    }


settings = Settings()

# ── Quick sanity check (visible in uvicorn startup logs) ─────────────────────
_host = settings.DATABASE_URL.split("@")[-1] if "@" in settings.DATABASE_URL else "?"
print(f"[Config] .env loaded from : {_ENV_FILE}")
print(f"[Config] DB host          : {_host}")
print(f"[Config] Debug            : {settings.DEBUG}")