"""
Database Schema Fix Script
Adds missing columns to existing tables
"""
import sys
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "backend"))

from sqlalchemy import text
from app.core.database import engine

print("=" * 70)
print("DATABASE SCHEMA FIX")
print("=" * 70)

# SQL statements to add missing columns
fixes = [
    {
        "name": "Add is_superuser to users table",
        "sql": """
            ALTER TABLE users 
            ADD COLUMN is_superuser BOOLEAN DEFAULT FALSE NOT NULL
            AFTER is_active
        """,
        "check": "SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = 'cyberbullying_db' AND TABLE_NAME = 'users' AND COLUMN_NAME = 'is_superuser'"
    },
    {
        "name": "Add updated_at to users table",
        "sql": """
            ALTER TABLE users 
            ADD COLUMN updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
            AFTER created_at
        """,
        "check": "SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = 'cyberbullying_db' AND TABLE_NAME = 'users' AND COLUMN_NAME = 'updated_at'"
    },
]

with engine.connect() as conn:
    for fix in fixes:
        print(f"\n[CHECK] {fix['name']}")
        
        # Check if column exists
        result = conn.execute(text(fix['check']))
        exists = result.scalar() > 0
        
        if exists:
            print(f"  ✓ Column already exists, skipping")
        else:
            print(f"  → Adding column...")
            try:
                conn.execute(text(fix['sql']))
                conn.commit()
                print(f"  ✓ Column added successfully")
            except Exception as e:
                print(f"  ✗ Error: {e}")
                conn.rollback()

print("\n" + "=" * 70)
print("DATABASE SCHEMA FIX COMPLETE")
print("=" * 70)
print("\nPlease restart the backend server:")
print("  1. Stop the current server (Ctrl+C)")
print("  2. Start it again: uvicorn app.main:app --reload --port 8000")
