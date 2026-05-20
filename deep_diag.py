"""
CyberGuard AI — Deep Backend Diagnostic
Run from project root:  python deep_diag.py
"""
import os, sys, traceback

ROOT = os.path.dirname(os.path.abspath(__file__))
BACKEND = os.path.join(ROOT, "backend")
sys.path.insert(0, BACKEND)

print("=" * 65)
print("1. READING YOUR ACTUAL BACKEND FILES")
print("=" * 65)

FILES = [
    "backend/app/main.py",
    "backend/app/core/database.py",
    "backend/app/core/config.py",
    "backend/app/core/security.py",
    "backend/app/models/user.py",
    "backend/app/schemas/user.py",
    "backend/app/api/deps.py",
    "backend/app/api/routes/auth.py",
    "backend/.env",
]
for f in FILES:
    path = os.path.join(ROOT, f)
    print(f"\n{'─'*60}")
    print(f"FILE: {f}")
    print('─'*60)
    if os.path.exists(path):
        with open(path, encoding="utf-8", errors="replace") as fh:
            print(fh.read())
    else:
        print("[NOT FOUND]")

print("\n" + "=" * 65)
print("2. TESTING IMPORTS ONE BY ONE")
print("=" * 65)

steps = [
    ("app.core.config",       "from app.core.config import settings; print('  DB URL:', settings.DATABASE_URL[:40])"),
    ("app.core.database",     "from app.core.database import engine, Base; print('  Engine type:', type(engine).__name__)"),
    ("app.core.security",     "from app.core.security import hash_password, verify_password; print('  hash ok:', bool(hash_password('test')))"),
    ("app.models.user",       "from app.models.user import User; print('  User table:', User.__tablename__)"),
    ("app.schemas.user",      "from app.schemas.user import UserCreate; print('  Schema ok')"),
    ("app.api.deps",          "from app.api.deps import get_db; print('  deps ok')"),
    ("app.api.routes.auth",   "from app.api.routes.auth import router; print('  auth router ok, routes:', [r.path for r in router.routes])"),
]

for name, code in steps:
    try:
        exec(code)
        print(f"  ✓ {name}")
    except Exception as e:
        print(f"  ✗ {name}")
        print(f"    ERROR: {e}")
        traceback.print_exc()

print("\n" + "=" * 65)
print("3. TESTING DB CONNECTION + TABLE CREATION")
print("=" * 65)
try:
    from app.core.database import engine, Base
    import app.models.user
    import app.models.detection
    import app.models.report
    Base.metadata.create_all(bind=engine)
    print("  ✓ Tables created / already exist")
except Exception as e:
    print(f"  ✗ DB error: {e}")
    traceback.print_exc()

print("\n" + "=" * 65)
print("4. TESTING ACTUAL REGISTER LOGIC")
print("=" * 65)
try:
    from app.core.database import SessionLocal
    from app.core.security import hash_password
    from app.models.user import User

    db = SessionLocal()

    # Check if test user exists
    existing = db.query(User).filter(User.email == "diag@test.com").first()
    if existing:
        print(f"  ℹ  Test user already exists (id={existing.id}), deleting...")
        db.delete(existing)
        db.commit()

    # Try creating
    u = User(
        username="diag_user",
        email="diag@test.com",
        hashed_password=hash_password("password123"),
        is_active=True,
        is_superuser=False,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    print(f"  ✓ User created: id={u.id}, username={u.username}")

    # Clean up
    db.delete(u)
    db.commit()
    print("  ✓ Test user cleaned up")
    db.close()

except Exception as e:
    print(f"  ✗ Register logic error: {e}")
    traceback.print_exc()

print("\n" + "=" * 65)
print("5. CHECK __init__.py FILES EXIST")
print("=" * 65)
inits = [
    "backend/app/__init__.py",
    "backend/app/core/__init__.py",
    "backend/app/models/__init__.py",
    "backend/app/schemas/__init__.py",
    "backend/app/api/__init__.py",
    "backend/app/api/routes/__init__.py",
]
for f in inits:
    path = os.path.join(ROOT, f)
    exists = os.path.exists(path)
    if not exists:
        # Create it
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, 'w').close()
        print(f"  CREATED: {f}")
    else:
        print(f"  ✓ exists: {f}")

print("\nDiagnostic complete — paste ALL output above.")