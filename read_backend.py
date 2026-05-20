"""
CyberGuard AI — Backend File Reader
=====================================
Run from your project root:
    python read_backend.py

Paste the FULL output here so I can see exactly what's in each file.
"""

import os

FILES_TO_READ = [
    "backend/app/main.py",
    "backend/app/core/database.py",
    "backend/app/core/config.py",
    "backend/app/core/security.py",
    "backend/app/models/user.py",
    "backend/app/models/detection.py",
    "backend/app/models/report.py",
    "backend/app/schemas/user.py",
    "backend/app/schemas/analysis.py",
    "backend/app/api/deps.py",
    "backend/app/api/routes/auth.py",
    "backend/app/api/routes/analysis.py",
    "backend/app/api/routes/history.py",
    "backend/app/api/routes/reports.py",
    "backend/app/api/routes/admin.py",
    "backend/.env",
]

for path in FILES_TO_READ:
    print("\n" + "=" * 70)
    print(f"FILE: {path}")
    print("=" * 70)
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            print(f.read())
    else:
        print(f"  [NOT FOUND]")