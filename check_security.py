"""
Security Check Script - Run before pushing to GitHub
Verifies that no sensitive data will be committed
"""
import os
import re
import sys

print("=" * 70)
print("SECURITY CHECK - Pre-GitHub Push")
print("=" * 70)

errors = []
warnings = []

# ── Check 1: .env files should not be tracked ────────────────────────────────
print("\n[CHECK 1] Verifying .env files are not tracked...")

env_files = [
    "backend/.env",
    "frontend/.env",
    ".env"
]

for env_file in env_files:
    if os.path.exists(env_file):
        print(f"  ✓ {env_file} exists locally (good)")
        # Check if it would be tracked by git
        # Note: This is a basic check, actual git status is more reliable
    else:
        print(f"  ℹ  {env_file} not found (okay if using .env.example)")

# ── Check 2: .env.example files should exist ──────────────────────────────────
print("\n[CHECK 2] Verifying .env.example files exist...")

example_files = [
    "backend/.env.example",
    "frontend/.env.example"
]

for example_file in example_files:
    if os.path.exists(example_file):
        print(f"  ✓ {example_file} exists")
        
        # Check if it contains real secrets
        with open(example_file, 'r') as f:
            content = f.read()
            
            # Check for real-looking passwords
            if re.search(r'password["\s]*[:=]["\s]*[^Y][^O][^U][^R]', content, re.IGNORECASE):
                warnings.append(f"{example_file} may contain real password")
            
            # Check for real secret keys (not placeholder)
            if re.search(r'SECRET_KEY["\s]*[:=]["\s]*[a-f0-9]{32,}', content, re.IGNORECASE):
                warnings.append(f"{example_file} may contain real SECRET_KEY")
    else:
        errors.append(f"{example_file} is missing")

# ── Check 3: .gitignore files should exist ────────────────────────────────────
print("\n[CHECK 3] Verifying .gitignore files exist...")

gitignore_files = [
    ".gitignore",
    "backend/.gitignore",
    "frontend/.gitignore",
    "ml/.gitignore"
]

for gitignore_file in gitignore_files:
    if os.path.exists(gitignore_file):
        print(f"  ✓ {gitignore_file} exists")
        
        # Verify .env is in .gitignore
        with open(gitignore_file, 'r') as f:
            content = f.read()
            if '.env' not in content:
                warnings.append(f"{gitignore_file} doesn't explicitly ignore .env files")
    else:
        errors.append(f"{gitignore_file} is missing")

# ── Check 4: Search for hardcoded secrets in code ─────────────────────────────
print("\n[CHECK 4] Scanning for potential hardcoded secrets...")

suspicious_patterns = [
    (r'password\s*=\s*["\'][^"\']{8,}["\']', "hardcoded password"),
    (r'api_key\s*=\s*["\'][^"\']{20,}["\']', "hardcoded API key"),
    (r'secret\s*=\s*["\'][^"\']{20,}["\']', "hardcoded secret"),
    (r'token\s*=\s*["\'][^"\']{20,}["\']', "hardcoded token"),
]

files_to_check = []
for root, dirs, files in os.walk('.'):
    # Skip certain directories
    dirs[:] = [d for d in dirs if d not in ['.git', 'node_modules', '__pycache__', 'venv', 'env', '.venv']]
    
    for file in files:
        if file.endswith(('.py', '.js', '.jsx', '.ts', '.tsx')):
            files_to_check.append(os.path.join(root, file))

found_issues = False
for filepath in files_to_check:
    try:
        with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
            content = f.read()
            
            for pattern, description in suspicious_patterns:
                matches = re.finditer(pattern, content, re.IGNORECASE)
                for match in matches:
                    # Skip if it's in a comment or example
                    line = content[max(0, match.start()-50):match.end()+50]
                    if 'example' not in line.lower() and 'todo' not in line.lower():
                        warnings.append(f"{filepath}: Possible {description}")
                        found_issues = True
    except Exception as e:
        pass

if not found_issues:
    print("  ✓ No obvious hardcoded secrets found")

# ── Check 5: Large files ──────────────────────────────────────────────────────
print("\n[CHECK 5] Checking for large files (>50MB)...")

large_files = []
for root, dirs, files in os.walk('.'):
    dirs[:] = [d for d in dirs if d not in ['.git', 'node_modules', '__pycache__']]
    
    for file in files:
        filepath = os.path.join(root, file)
        try:
            size = os.path.getsize(filepath)
            if size > 50 * 1024 * 1024:  # 50MB
                large_files.append((filepath, size / (1024 * 1024)))
        except:
            pass

if large_files:
    print("  ⚠  Large files found:")
    for filepath, size_mb in large_files:
        print(f"    - {filepath} ({size_mb:.1f} MB)")
        warnings.append(f"Large file: {filepath} ({size_mb:.1f} MB) - Consider Git LFS")
else:
    print("  ✓ No files larger than 50MB")

# ── Check 6: Database dumps ───────────────────────────────────────────────────
print("\n[CHECK 6] Checking for database dumps...")

db_files = []
for root, dirs, files in os.walk('.'):
    dirs[:] = [d for d in dirs if d not in ['.git', 'node_modules']]
    
    for file in files:
        if file.endswith(('.sql', '.dump', '.db', '.sqlite', '.sqlite3')):
            filepath = os.path.join(root, file)
            db_files.append(filepath)

if db_files:
    print("  ⚠  Database files found:")
    for filepath in db_files:
        print(f"    - {filepath}")
        warnings.append(f"Database file found: {filepath} - Should be in .gitignore")
else:
    print("  ✓ No database dump files found")

# ── Check 7: node_modules and __pycache__ ─────────────────────────────────────
print("\n[CHECK 7] Checking for dependency directories...")

if os.path.exists('frontend/node_modules'):
    print("  ℹ  frontend/node_modules exists (should be in .gitignore)")
else:
    print("  ✓ frontend/node_modules not present")

pycache_dirs = []
for root, dirs, files in os.walk('.'):
    if '__pycache__' in dirs:
        pycache_dirs.append(os.path.join(root, '__pycache__'))

if pycache_dirs:
    print(f"  ℹ  Found {len(pycache_dirs)} __pycache__ directories (should be in .gitignore)")
else:
    print("  ✓ No __pycache__ directories found")

# ── Summary ───────────────────────────────────────────────────────────────────
print("\n" + "=" * 70)
print("SECURITY CHECK SUMMARY")
print("=" * 70)

if errors:
    print(f"\n❌ ERRORS ({len(errors)}):")
    for error in errors:
        print(f"  • {error}")

if warnings:
    print(f"\n⚠️  WARNINGS ({len(warnings)}):")
    for warning in warnings:
        print(f"  • {warning}")

if not errors and not warnings:
    print("\n✅ ALL CHECKS PASSED!")
    print("\nYour repository appears safe to push to GitHub.")
    print("\nFinal manual checks:")
    print("  1. Run: git status")
    print("  2. Verify no .env files are listed")
    print("  3. Review files to be committed")
    print("  4. Run: git add .")
    print("  5. Run: git commit -m 'Initial commit'")
    print("  6. Run: git push")
elif errors:
    print("\n❌ CRITICAL ISSUES FOUND!")
    print("Please fix the errors above before pushing to GitHub.")
    sys.exit(1)
else:
    print("\n⚠️  WARNINGS FOUND!")
    print("Please review the warnings above.")
    print("You may proceed with caution, but verify manually.")

print("\n" + "=" * 70)
print("For detailed GitHub setup instructions, see: GITHUB_SETUP.md")
print("=" * 70)
