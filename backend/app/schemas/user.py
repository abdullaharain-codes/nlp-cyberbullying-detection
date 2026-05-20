"""
CyberGuard AI — Pydantic Schemas
Place at: backend/app/schemas/user.py
"""

from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional
from datetime import datetime


# ── User schemas ──────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

    @field_validator("username")
    @classmethod
    def username_valid(cls, v):
        v = v.strip()
        if len(v) < 3:
            raise ValueError("Username must be at least 3 characters")
        if len(v) > 50:
            raise ValueError("Username too long (max 50 characters)")
        return v

    @field_validator("password")
    @classmethod
    def password_strength(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserLogin(BaseModel):
    username: str     # FastAPI OAuth2 uses 'username' field (can be email)
    password: str


class UserOut(BaseModel):
    id:           int
    username:     str
    email:        str
    is_active:    bool
    is_superuser: bool
    created_at:   Optional[datetime] = None

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    is_active:    Optional[bool] = None
    is_superuser: Optional[bool] = None
    username:     Optional[str]  = None


class Token(BaseModel):
    access_token: str
    token_type:   str = "bearer"