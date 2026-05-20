"""
Fix Detections Table Schema
"""
import sys
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "backend"))

from sqlalchemy import text
from app.core.database import engine

print("=" * 70)
print("FIX DETECTIONS TABLE SCHEMA")
print("=" * 70)

# Check current columns
with engine.connect() as conn:
    print("\n[CURRENT SCHEMA]")
    result = conn.execute(text("""
        SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
        FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = 'cyberbullying_db' 
        AND TABLE_NAME = 'detections'
        ORDER BY ORDINAL_POSITION
    """))
    
    existing_columns = []
    for row in result:
        existing_columns.append(row[0])
        print(f"  {row[0]:30s} {row[1]:15s} NULL={row[2]:3s}")
    
    # Define required columns
    required_columns = {
        'text': "ADD COLUMN text TEXT NOT NULL AFTER user_id",
        'text_preview': "ADD COLUMN text_preview VARCHAR(200) AFTER text",
        'token_scores': "ADD COLUMN token_scores JSON AFTER model_used",
        'distilbert_confidence': "ADD COLUMN distilbert_confidence FLOAT AFTER token_scores",
        'ensemble_confidence': "ADD COLUMN ensemble_confidence FLOAT AFTER distilbert_confidence",
        'language': "ADD COLUMN language VARCHAR(10) DEFAULT 'en' AFTER ensemble_confidence",
    }
    
    print("\n[ADDING MISSING COLUMNS]")
    for col_name, alter_sql in required_columns.items():
        if col_name not in existing_columns:
            print(f"\n  → Adding column: {col_name}")
            try:
                conn.execute(text(f"ALTER TABLE detections {alter_sql}"))
                conn.commit()
                print(f"    ✓ Added successfully")
            except Exception as e:
                print(f"    ✗ Error: {e}")
                conn.rollback()
        else:
            print(f"  ✓ Column '{col_name}' already exists")

print("\n" + "=" * 70)
print("DETECTIONS TABLE FIX COMPLETE")
print("=" * 70)
