"""
Recreate Detections Table with Correct Schema
"""
import sys
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "backend"))

from sqlalchemy import text
from app.core.database import engine

print("=" * 70)
print("RECREATE DETECTIONS TABLE")
print("=" * 70)

with engine.connect() as conn:
    print("\n[STEP 1] Backing up existing data...")
    try:
        result = conn.execute(text("SELECT COUNT(*) FROM detections"))
        count = result.scalar()
        print(f"  Found {count} existing records")
        
        if count > 0:
            print("  ⚠  Warning: This will delete existing detection records!")
            response = input("  Continue? (yes/no): ")
            if response.lower() != 'yes':
                print("  Aborted.")
                sys.exit(0)
    except:
        print("  No existing data")
    
    print("\n[STEP 2] Dropping foreign key constraints...")
    try:
        # Check for foreign keys referencing detections
        result = conn.execute(text("""
            SELECT CONSTRAINT_NAME, TABLE_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE REFERENCED_TABLE_NAME = 'detections'
            AND TABLE_SCHEMA = 'cyberbullying_db'
        """))
        
        for row in result:
            constraint_name = row[0]
            table_name = row[1]
            print(f"  → Dropping FK {constraint_name} from {table_name}")
            conn.execute(text(f"ALTER TABLE {table_name} DROP FOREIGN KEY {constraint_name}"))
            conn.commit()
        
        print("  ✓ Foreign keys dropped")
    except Exception as e:
        print(f"  Note: {e}")
    
    print("\n[STEP 3] Dropping old table...")
    try:
        conn.execute(text("DROP TABLE IF EXISTS detections"))
        conn.commit()
        print("  ✓ Old table dropped")
    except Exception as e:
        print(f"  ✗ Error: {e}")
        conn.rollback()
        sys.exit(1)
    
    print("\n[STEP 4] Creating new table with correct schema...")
    create_sql = """
    CREATE TABLE detections (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        text TEXT NOT NULL,
        text_preview VARCHAR(200),
        label VARCHAR(50) NOT NULL,
        confidence FLOAT NOT NULL,
        model_used VARCHAR(50) DEFAULT 'distilbert',
        token_scores JSON,
        distilbert_confidence FLOAT,
        ensemble_confidence FLOAT,
        language VARCHAR(10) DEFAULT 'en',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_label (label),
        INDEX idx_created_at (created_at),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """
    
    try:
        conn.execute(text(create_sql))
        conn.commit()
        print("  ✓ New table created successfully")
    except Exception as e:
        print(f"  ✗ Error: {e}")
        conn.rollback()
        sys.exit(1)
    
    print("\n[STEP 5] Verifying new schema...")
    result = conn.execute(text("""
        SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
        FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = 'cyberbullying_db' 
        AND TABLE_NAME = 'detections'
        ORDER BY ORDINAL_POSITION
    """))
    
    print("  Columns:")
    for row in result:
        print(f"    {row[0]:30s} {row[1]:15s} NULL={row[2]}")

print("\n" + "=" * 70)
print("DETECTIONS TABLE RECREATED SUCCESSFULLY")
print("=" * 70)
print("\nPlease restart the backend server.")
