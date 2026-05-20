"""
Backend Test Script - Comprehensive Testing
"""
import sys
import os

# Add project root to path
ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, "backend"))

print("=" * 70)
print("BACKEND COMPREHENSIVE TEST")
print("=" * 70)

# Test 1: Configuration Loading
print("\n[TEST 1] Configuration Loading")
try:
    from app.core.config import settings
    print(f"  ✓ Config loaded")
    print(f"    - APP_NAME: {settings.APP_NAME}")
    print(f"    - DEBUG: {settings.DEBUG}")
    print(f"    - DATABASE_URL: {settings.DATABASE_URL[:50]}...")
    print(f"    - SECRET_KEY: {'*' * 20} (hidden)")
except Exception as e:
    print(f"  ✗ Config error: {e}")
    sys.exit(1)

# Test 2: Database Connection
print("\n[TEST 2] Database Connection")
try:
    from app.core.database import engine, Base
    from sqlalchemy import text
    
    with engine.connect() as conn:
        result = conn.execute(text("SELECT 1"))
        print(f"  ✓ Database connection successful")
except Exception as e:
    print(f"  ✗ Database connection failed: {e}")
    print(f"    Make sure MySQL is running and credentials are correct")
    print(f"    DATABASE_URL: {settings.DATABASE_URL}")

# Test 3: Create Tables
print("\n[TEST 3] Create Database Tables")
try:
    from app.core.database import create_tables
    create_tables()
    print(f"  ✓ Tables created/verified")
except Exception as e:
    print(f"  ✗ Table creation failed: {e}")

# Test 4: Security Functions
print("\n[TEST 4] Security Functions")
try:
    from app.core.security import hash_password, verify_password, create_access_token
    
    test_password = "test123"
    hashed = hash_password(test_password)
    print(f"  ✓ Password hashing works")
    
    if verify_password(test_password, hashed):
        print(f"  ✓ Password verification works")
    else:
        print(f"  ✗ Password verification failed")
    
    token = create_access_token({"sub": "1"})
    print(f"  ✓ JWT token creation works")
except Exception as e:
    print(f"  ✗ Security functions error: {e}")

# Test 5: Models Import
print("\n[TEST 5] Database Models")
try:
    from app.models.user import User
    from app.models.detection import Detection
    from app.models.report import Report
    print(f"  ✓ User model: {User.__tablename__}")
    print(f"  ✓ Detection model: {Detection.__tablename__}")
    print(f"  ✓ Report model: {Report.__tablename__}")
except Exception as e:
    print(f"  ✗ Models import error: {e}")

# Test 6: Schemas Import
print("\n[TEST 6] Pydantic Schemas")
try:
    from app.schemas.user import UserCreate, UserLogin, UserOut
    from app.schemas.analysis import AnalysisRequest, AnalysisResponse
    print(f"  ✓ User schemas imported")
    print(f"  ✓ Analysis schemas imported")
except Exception as e:
    print(f"  ✗ Schemas import error: {e}")

# Test 7: API Routes Import
print("\n[TEST 7] API Routes")
try:
    from app.api.routes import auth, analysis, history, reports, admin
    print(f"  ✓ Auth routes imported")
    print(f"  ✓ Analysis routes imported")
    print(f"  ✓ History routes imported")
    print(f"  ✓ Reports routes imported")
    print(f"  ✓ Admin routes imported")
except Exception as e:
    print(f"  ✗ Routes import error: {e}")

# Test 8: FastAPI App Creation
print("\n[TEST 8] FastAPI Application")
try:
    from app.main import create_app
    app = create_app()
    print(f"  ✓ FastAPI app created")
    print(f"    - Title: {app.title}")
    print(f"    - Version: {app.version}")
    print(f"    - Routes: {len(app.routes)}")
except Exception as e:
    print(f"  ✗ App creation error: {e}")

# Test 9: ML Models Check
print("\n[TEST 9] ML Models Availability")
try:
    ml_models_dir = os.path.join(ROOT, "ml", "models")
    required_files = [
        "ensemble_model.pkl",
        "tfidf_vectorizer.pkl",
        "label_encoder.pkl",
        "distilbert_cyberbullying/config.json",
    ]
    
    all_present = True
    for file in required_files:
        path = os.path.join(ml_models_dir, file)
        if os.path.exists(path):
            print(f"  ✓ {file}")
        else:
            print(f"  ✗ {file} - MISSING")
            all_present = False
    
    if all_present:
        print(f"  ✓ All ML models present")
except Exception as e:
    print(f"  ✗ ML models check error: {e}")

# Test 10: ML Prediction Module
print("\n[TEST 10] ML Prediction Module")
try:
    from ml.src.predict import get_predictor
    print(f"  ✓ Prediction module imported")
    print(f"    Note: Models will be loaded on first prediction")
except Exception as e:
    print(f"  ✗ Prediction module error: {e}")
    print(f"    This is OK if you haven't trained models yet")

print("\n" + "=" * 70)
print("BACKEND TEST COMPLETE")
print("=" * 70)
print("\nNext steps:")
print("1. If all tests passed, start the backend:")
print("   cd backend")
print("   uvicorn app.main:app --reload --port 8000")
print("\n2. Then start the frontend:")
print("   cd frontend")
print("   npm run dev")
