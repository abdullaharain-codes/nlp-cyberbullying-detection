"""
API Integration Test Script
"""
import requests
import json

BASE_URL = "http://127.0.0.1:8000"

print("=" * 70)
print("API INTEGRATION TESTS")
print("=" * 70)

# Test 1: Health Check
print("\n[TEST 1] Health Check")
try:
    response = requests.get(f"{BASE_URL}/health")
    print(f"  Status: {response.status_code}")
    print(f"  Response: {response.json()}")
    assert response.status_code == 200
    print("  ✓ Health check passed")
except Exception as e:
    print(f"  ✗ Health check failed: {e}")

# Test 2: Register User
print("\n[TEST 2] User Registration")
try:
    # Try to register a test user
    user_data = {
        "username": "testuser123",
        "email": "testuser123@example.com",
        "password": "testpass123"
    }
    response = requests.post(f"{BASE_URL}/auth/register", json=user_data)
    print(f"  Status: {response.status_code}")
    
    if response.status_code == 201:
        user = response.json()
        print(f"  ✓ User registered successfully")
        print(f"    - ID: {user['id']}")
        print(f"    - Username: {user['username']}")
        print(f"    - Email: {user['email']}")
    elif response.status_code == 400:
        print(f"  ℹ  User already exists (this is OK)")
        print(f"    Response: {response.json()}")
    else:
        print(f"  ✗ Unexpected status: {response.status_code}")
        print(f"    Response: {response.json()}")
except Exception as e:
    print(f"  ✗ Registration failed: {e}")

# Test 3: Login
print("\n[TEST 3] User Login")
try:
    login_data = {
        "username": "testuser123",
        "password": "testpass123"
    }
    response = requests.post(f"{BASE_URL}/auth/login", json=login_data)
    print(f"  Status: {response.status_code}")
    
    if response.status_code == 200:
        token_data = response.json()
        access_token = token_data["access_token"]
        print(f"  ✓ Login successful")
        print(f"    - Token: {access_token[:30]}...")
        
        # Test 4: Get Current User
        print("\n[TEST 4] Get Current User Profile")
        headers = {"Authorization": f"Bearer {access_token}"}
        response = requests.get(f"{BASE_URL}/auth/me", headers=headers)
        print(f"  Status: {response.status_code}")
        
        if response.status_code == 200:
            user = response.json()
            print(f"  ✓ Profile retrieved")
            print(f"    - Username: {user['username']}")
            print(f"    - Email: {user['email']}")
            print(f"    - Is Active: {user['is_active']}")
            print(f"    - Is Superuser: {user['is_superuser']}")
            
            # Test 5: Analyze Text
            print("\n[TEST 5] Text Analysis")
            analysis_data = {
                "text": "I hate you so much, you are disgusting",
                "model_preference": "distilbert"
            }
            response = requests.post(
                f"{BASE_URL}/analysis/analyze",
                json=analysis_data,
                headers=headers
            )
            print(f"  Status: {response.status_code}")
            
            if response.status_code == 200:
                result = response.json()
                print(f"  ✓ Analysis successful")
                print(f"    - Label: {result['label']}")
                print(f"    - Confidence: {result['confidence']:.2%}")
                print(f"    - Model: {result['model_used']}")
                
                # Test 6: Get History
                print("\n[TEST 6] Get Detection History")
                response = requests.get(f"{BASE_URL}/history/", headers=headers)
                print(f"  Status: {response.status_code}")
                
                if response.status_code == 200:
                    history = response.json()
                    print(f"  ✓ History retrieved")
                    print(f"    - Total items: {history['total']}")
                    print(f"    - Current page: {history['page']}")
                    if history['items']:
                        print(f"    - Latest detection: {history['items'][0]['label']}")
                else:
                    print(f"  ✗ History retrieval failed")
                    print(f"    Response: {response.json()}")
            else:
                print(f"  ✗ Analysis failed")
                print(f"    Response: {response.json()}")
        else:
            print(f"  ✗ Profile retrieval failed")
            print(f"    Response: {response.json()}")
    else:
        print(f"  ✗ Login failed")
        print(f"    Response: {response.json()}")
except Exception as e:
    print(f"  ✗ Login test failed: {e}")

print("\n" + "=" * 70)
print("API TESTS COMPLETE")
print("=" * 70)
