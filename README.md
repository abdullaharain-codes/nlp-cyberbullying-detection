# 🛡️ CyberGuard AI - Cyberbullying Detection Platform

![CyberGuard AI](docs/screenshots/dashboard_cyberguard_ai.png)

An advanced AI-powered platform for detecting and analyzing cyberbullying, hate speech, and toxic content in real-time using state-of-the-art machine learning models.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Machine Learning Models](#machine-learning-models)
- [Screenshots](#screenshots)
- [Configuration](#configuration)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## 🎯 Overview

CyberGuard AI is a comprehensive cyberbullying detection system that combines:
- **Deep Learning**: DistilBERT transformer model for contextual understanding
- **Ensemble Learning**: Multiple ML models for robust predictions
- **Real-time Analysis**: Instant text analysis with confidence scores
- **User Management**: Secure authentication and role-based access
- **Analytics Dashboard**: Comprehensive insights and reporting

### Key Capabilities

- ✅ Multi-class toxicity detection (6 categories)
- ✅ Token-level analysis and highlighting
- ✅ Confidence scoring and severity assessment
- ✅ Historical tracking and analytics
- ✅ Admin panel for user management
- ✅ RESTful API for integration
- ✅ Production-ready deployment

## ✨ Features

### 🔍 Analysis Engine
- **Real-time Detection**: Analyze text instantly with ML models
- **Multi-label Classification**: Detects 6 types of toxic content:
  - Not toxic
  - Offensive language
  - Harassment
  - Cyberbullying
  - Hate speech
  - Threats
- **Token-level Insights**: Highlights problematic words/phrases
- **Confidence Scores**: Provides prediction confidence percentages
- **Severity Assessment**: Rates toxicity severity (0.0 - 1.0)

### 📊 Dashboard & Analytics
- **Overview Statistics**: Total detections, toxic content percentage
- **Trend Analysis**: Detection patterns over time
- **Category Breakdown**: Distribution of toxicity types
- **Recent Activity**: Latest detection results

### 📜 History Management
- **Detection Archive**: Complete history of all analyses
- **Filtering**: Filter by toxicity type
- **Pagination**: Efficient browsing of large datasets
- **Export**: Download detection data

### 📝 Reporting System
- **Custom Reports**: Generate detailed analysis reports
- **Multiple Formats**: Summary, detailed, and audit reports
- **Historical Data**: Include past detection statistics

### 👥 User Management
- **Secure Authentication**: JWT-based auth system
- **Role-based Access**: User and admin roles
- **Profile Management**: User account settings
- **Admin Panel**: User administration interface

## 🛠️ Technology Stack

### Backend
- **Framework**: FastAPI (Python 3.8+)
- **Database**: MySQL 8.0
- **ORM**: SQLAlchemy 2.0
- **Authentication**: JWT (python-jose)
- **Security**: Passlib with bcrypt
- **API Server**: Uvicorn (ASGI)

### Machine Learning
- **Deep Learning**: 
  - DistilBERT (Hugging Face Transformers)
  - PyTorch 2.0+
- **Traditional ML**:
  - Scikit-learn (Ensemble methods)
  - TF-IDF vectorization
- **NLP Processing**:
  - NLTK
  - Emoji library
  - LangDetect

### Frontend
- **Framework**: React 18.3
- **Build Tool**: Vite 5.4
- **Styling**: Custom CSS (no framework dependencies)
- **Routing**: Hash-based routing
- **State Management**: React Context API
- **HTTP Client**: Fetch API

### Development Tools
- **API Testing**: Python requests
- **Code Quality**: ESLint
- **Version Control**: Git

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Login    │  │Dashboard │  │ Analyze  │  │ History  │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP/REST API
┌────────────────────────┴────────────────────────────────────┐
│                    Backend (FastAPI)                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │   Auth   │  │ Analysis │  │ History  │  │  Admin   │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
│         │              │              │              │       │
│         └──────────────┴──────────────┴──────────────┘       │
│                         │                                     │
│                    ┌────┴─────┐                              │
│                    │ Database │                              │
│                    │  (MySQL) │                              │
│                    └──────────┘                              │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────┴────────────────────────────────────┐
│                   ML Pipeline (PyTorch)                      │
│  ┌──────────────┐         ┌──────────────┐                 │
│  │  DistilBERT  │         │   Ensemble   │                 │
│  │ Transformer  │         │  (LR + RF)   │                 │
│  └──────────────┘         └──────────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

## 📦 Installation

### Prerequisites

1. **Python 3.8+**
   ```bash
   python --version
   ```

2. **Node.js 16+ and npm**
   ```bash
   node --version
   npm --version
   ```

3. **MySQL 8.0+**
   - Install MySQL Server
   - Create database: `cyberbullying_db`

### Step 1: Clone Repository

```bash
git clone <repository-url>
cd cyberbullying-detection
```

### Step 2: Backend Setup

```bash
# Navigate to backend
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your database credentials

# Create database tables
python -c "from app.core.database import create_tables; create_tables()"
```

### Step 3: Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install Node dependencies
npm install

# Configure environment
# Edit .env if needed (default: VITE_API_BASE=http://127.0.0.1:8000)
```

### Step 4: Verify ML Models

```bash
# From project root
python check_models.py
```

All models should show ✓ Found.

## 🚀 Quick Start

### Option 1: Using STARTUP.txt

See `STARTUP.txt` for detailed step-by-step instructions.

### Option 2: Quick Commands

**Terminal 1 - Backend:**
```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

**Access Application:**
- Frontend: http://localhost:3000
- Backend API: http://127.0.0.1:8000
- API Docs: http://127.0.0.1:8000/docs

### First Time Setup

1. Open http://localhost:3000
2. Click "Register" and create an account
3. Login with your credentials
4. Start analyzing text!

### Create Admin User (Optional)

```sql
USE cyberbullying_db;
UPDATE users SET is_superuser = 1 WHERE username = 'your_username';
```

## 📁 Project Structure

```
cyberbullying-detection/
├── backend/                    # FastAPI backend
│   ├── app/
│   │   ├── api/               # API routes
│   │   │   ├── routes/        # Endpoint handlers
│   │   │   │   ├── auth.py    # Authentication
│   │   │   │   ├── analysis.py # Text analysis
│   │   │   │   ├── history.py  # Detection history
│   │   │   │   ├── reports.py  # Report generation
│   │   │   │   └── admin.py    # Admin operations
│   │   │   └── deps.py        # Dependencies
│   │   ├── core/              # Core functionality
│   │   │   ├── config.py      # Configuration
│   │   │   ├── database.py    # Database setup
│   │   │   └── security.py    # Auth & security
│   │   ├── models/            # SQLAlchemy models
│   │   │   ├── user.py
│   │   │   ├── detection.py
│   │   │   └── report.py
│   │   ├── schemas/           # Pydantic schemas
│   │   │   ├── user.py
│   │   │   └── analysis.py
│   │   └── main.py            # FastAPI app
│   ├── requirements.txt       # Python dependencies
│   └── .env                   # Environment config
│
├── frontend/                   # React frontend
│   ├── src/
│   │   ├── api/               # API client
│   │   │   └── client.js
│   │   ├── components/        # React components
│   │   │   ├── layout/        # Layout components
│   │   │   └── ui/            # UI components
│   │   ├── pages/             # Page components
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── AnalyzePage.jsx
│   │   │   ├── HistoryPage.jsx
│   │   │   ├── ReportsPage.jsx
│   │   │   └── AdminPage.jsx
│   │   ├── store/             # State management
│   │   │   └── AuthContext.jsx
│   │   ├── App.jsx            # Root component
│   │   └── main.jsx           # Entry point
│   ├── package.json           # Node dependencies
│   ├── vite.config.js         # Vite configuration
│   └── index.html             # HTML template
│
├── ml/                         # Machine learning
│   ├── src/
│   │   ├── predict.py         # Inference engine
│   │   ├── preprocess.py      # Text preprocessing
│   │   └── train.py           # Model training
│   ├── models/                # Trained models
│   │   ├── distilbert_cyberbullying/
│   │   ├── ensemble_model.pkl
│   │   ├── tfidf_vectorizer.pkl
│   │   └── label_encoder.pkl
│   ├── data/                  # Training data
│   │   ├── raw/
│   │   └── processed/
│   └── requirements_ml.txt    # ML dependencies
│
├── docs/                       # Documentation
│   ├── screenshots/           # UI screenshots
│   └── DATASETS.md            # Dataset info
│
├── test_backend.py            # Backend tests
├── test_api.py                # API integration tests
├── test_ml.py                 # ML model tests
├── check_models.py            # Model verification
├── fix_database.py            # Database fixes
├── STARTUP.txt                # Quick start guide
└── README.md                  # This file
```

## 📚 API Documentation

### Authentication Endpoints

#### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "username": "string",
  "email": "user@example.com",
  "password": "string"
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "username": "string",
  "password": "string"
}

Response: {
  "access_token": "string",
  "token_type": "bearer"
}
```

#### Get Current User
```http
GET /auth/me
Authorization: Bearer <token>
```

### Analysis Endpoints

#### Analyze Text
```http
POST /analysis/analyze
Authorization: Bearer <token>
Content-Type: application/json

{
  "text": "string",
  "model_preference": "distilbert"
}

Response: {
  "id": 1,
  "label": "Hate speech",
  "confidence": 0.8532,
  "model_used": "distilbert",
  "text_preview": "string",
  "token_scores": [...],
  "distilbert_confidence": 0.8532,
  "ensemble_confidence": 0.7821,
  "language": "en",
  "created_at": "2026-05-20T22:00:00"
}
```

### History Endpoints

#### Get Detection History
```http
GET /history/?page=1&limit=10&filter=all
Authorization: Bearer <token>
```

#### Delete Detection
```http
DELETE /history/{detection_id}
Authorization: Bearer <token>
```

### Admin Endpoints

#### List All Users
```http
GET /admin/users
Authorization: Bearer <admin-token>
```

#### Update User
```http
PATCH /admin/users/{user_id}
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "is_active": true,
  "is_superuser": false
}
```

### Interactive API Documentation

Visit http://127.0.0.1:8000/docs when backend is running for full interactive API documentation.

## 🤖 Machine Learning Models

### DistilBERT Model

- **Architecture**: DistilBERT (distilled BERT)
- **Parameters**: ~66M
- **Training**: Fine-tuned on cyberbullying datasets
- **Performance**: ~85% accuracy
- **Features**:
  - Contextual understanding
  - Token-level analysis
  - Multi-class classification

### Ensemble Model

- **Components**:
  - Logistic Regression
  - Random Forest
- **Features**: TF-IDF vectorization
- **Performance**: ~82% accuracy
- **Use Case**: Fast inference, backup model

### Label Categories

| ID | Label | Severity | Description |
|----|-------|----------|-------------|
| 0 | Not toxic | 0.0 | Safe content |
| 1 | Offensive | 0.3 | Mildly offensive language |
| 2 | Harassment | 0.5 | Targeted harassment |
| 3 | Cyberbullying | 0.7 | Bullying behavior |
| 4 | Hate speech | 0.85 | Hate-based content |
| 5 | Threat | 1.0 | Threatening content |

### Model Files

```
ml/models/
├── distilbert_cyberbullying/    # DistilBERT model
│   ├── config.json
│   ├── pytorch_model.bin
│   └── tokenizer files
├── ensemble_model.pkl           # Ensemble classifier
├── tfidf_vectorizer.pkl         # TF-IDF vectorizer
├── label_encoder.pkl            # Label encoder
└── training_report.json         # Training metrics
```

## 📸 Screenshots

### Login Page
![Login](docs/screenshots/login_cyberguard_ai.png)

### Dashboard
![Dashboard](docs/screenshots/dashboard_cyberguard_ai.png)

### Text Analysis
![Analyze](docs/screenshots/analyze_cyberguard_ai.png)

### Detection History
![History](docs/screenshots/history_cyberguard_ai.png)

### Reports
![Reports](docs/screenshots/reports_cyberguard_ai.png)

### Admin Panel
![Admin](docs/screenshots/admin_cyberguard_ai.png)

## ⚙️ Configuration

### Backend Configuration (backend/.env)

```env
# Database
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/cyberbullying_db

# JWT
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440

# App
DEBUG=True
USE_DISTILBERT=True

# CORS
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

### Frontend Configuration (frontend/.env)

```env
VITE_API_BASE=http://127.0.0.1:8000
```

### Database Configuration

```sql
-- Create database
CREATE DATABASE cyberbullying_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user (optional)
CREATE USER 'cyberguard'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON cyberbullying_db.* TO 'cyberguard'@'localhost';
FLUSH PRIVILEGES;
```

## 🧪 Testing

### Backend Tests

```bash
# Test backend components
python test_backend.py

# Test API endpoints
python test_api.py

# Test ML models
python test_ml.py

# Check model files
python check_models.py
```

### Frontend Tests

```bash
cd frontend
npm run lint
```

### Manual Testing

1. **Authentication Flow**
   - Register new user
   - Login with credentials
   - Access protected routes
   - Logout

2. **Analysis Flow**
   - Submit toxic text
   - Submit safe text
   - Check confidence scores
   - Verify token highlighting

3. **History Flow**
   - View detection history
   - Filter by category
   - Paginate results
   - Delete detections

4. **Admin Flow**
   - List all users
   - Update user status
   - Delete users

## 🔧 Troubleshooting

### Common Issues

#### Backend won't start

**Problem**: `ModuleNotFoundError` or import errors

**Solution**:
```bash
pip install -r backend/requirements.txt
```

**Problem**: Database connection error

**Solution**:
- Check MySQL is running
- Verify credentials in backend/.env
- Test connection: `python test_backend.py`

#### Frontend won't start

**Problem**: `Cannot find module` errors

**Solution**:
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

**Problem**: Port 3000 already in use

**Solution**:
```bash
# Use different port
npm run dev -- --port 3001
```

#### ML Models not loading

**Problem**: Model files missing

**Solution**:
```bash
python check_models.py
# If models are missing, you need to train them or obtain pre-trained models
```

**Problem**: `tuple index out of range` error

**Solution**: Already fixed in predict.py (attention mechanism issue)

#### Database Schema Issues

**Problem**: Column not found errors

**Solution**:
```bash
# Fix users table
python fix_database.py

# Fix detections table
python recreate_detections_table.py
```

### Debug Mode

Enable detailed logging:

**Backend**:
```python
# In backend/.env
DEBUG=True
```

**Frontend**:
```javascript
// Check browser console (F12)
```

### Getting Help

1. Check error messages in terminal
2. Review backend logs
3. Check browser console (F12)
4. Verify all prerequisites are installed
5. Ensure correct Python/Node versions

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

### Code Style

- **Python**: Follow PEP 8
- **JavaScript**: Follow ESLint rules
- **Commits**: Use descriptive commit messages

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **Hugging Face**: For DistilBERT model and transformers library
- **FastAPI**: For the excellent web framework
- **React**: For the frontend framework
- **Scikit-learn**: For machine learning utilities
- **PyTorch**: For deep learning capabilities

## 📞 Support

For issues, questions, or suggestions:
- Create an issue in the repository
- Check existing documentation
- Review troubleshooting section

---

**Built with ❤️ for a safer internet.**

Developed by **Abdullah**

*CyberGuard AI - Protecting digital spaces through intelligent content moderation*
