# ClinicCare EMR System

A mini Electronic Medical Records (EMR) system for healthcare providers to record patient consultation notes with ICD-10 diagnosis codes.

## Overview

ClinicCare is a full-stack web application that enables healthcare providers to:
- Securely authenticate and access the system
- Search for ICD-10 diagnosis codes
- Create and manage patient consultation records
- View consultation history with associated diagnosis codes

## Technology Stack

### Backend
- **FastAPI** - Modern Python web framework for building APIs
- **SQLAlchemy** - SQL toolkit and ORM
- **Pydantic** - Data validation using Python type annotations
- **PostgreSQL** - Relational database
- **python-jose** - JWT token generation and validation
- **passlib** - Password hashing with bcrypt
- **Hypothesis** - Property-based testing framework

### Frontend
- **Vue 3** - Progressive JavaScript framework
- **Vue Router** - Official router for Vue.js
- **Axios** - Promise-based HTTP client
- **Vite** - Next-generation frontend build tool
- **TailwindCSS** - Utility-first CSS framework
- **Vitest** - Blazing fast unit test framework
- **fast-check** - Property-based testing for JavaScript

### Infrastructure
- **Docker** - Container platform for PostgreSQL

## Prerequisites

- **Docker** and **Docker Compose** (for PostgreSQL database)
- **Python 3.11+** (for backend)
- **Node.js 18+** and **npm** (for frontend)
- **Git** (for version control)

## Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd clinic-care
```

### 2. Start PostgreSQL Database

```bash
docker-compose up -d
```

This starts a PostgreSQL database container with:
- **Container name:** clinic-care-db
- **Port:** 5432
- **Database:** clinic_care
- **Username:** postgres
- **Password:** postgres

Verify the database is running:
```bash
docker ps
```

### 3. Set Up Backend

#### Install Python Dependencies

Use a virtual environment:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

#### Configure Environment Variables (Optional)

Create a `.env` file in the `backend/` directory:
```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/clinic_care
SECRET_KEY=your-secret-key-change-in-production
```

See the [Environment Variables](#environment-variables) section for all available options.

#### Initialize Database

Run the initialization script to create tables and populate initial data:

```bash
python scripts/init_db.py
```

This script will:
- Create all necessary database tables (users, diagnosis_codes, consultations)
- Create a default admin user (username: `admin`, password: `admin123`)
- Populate 100 ICD-10 diagnosis codes from various medical categories

#### Start Backend Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- **API Base URL:** http://localhost:8000
- **API Documentation:** http://localhost:8000/docs (Swagger UI)
- **Alternative Docs:** http://localhost:8000/redoc (ReDoc)

### 4. Set Up Frontend

#### Install Node.js Dependencies

```bash
cd frontend
npm install
```

#### Start Development Server

```bash
npm run dev
```

The frontend will be available at:
- **Frontend URL:** http://localhost:5173

### 5. Access the Application

1. Open your browser and navigate to http://localhost:5173
2. Log in with the default credentials:
   - **Username:** admin
   - **Password:** admin123
3. Start creating consultations!

## Environment Variables

### Backend Environment Variables

Create a `.env` file in the `backend/` directory:

```bash
# Database Configuration
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/clinic_care

# JWT Configuration
SECRET_KEY=your-secret-key-change-in-production-use-long-random-string
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_DAYS=30

# Application Configuration
API_TITLE=ClinicCare EMR API
API_VERSION=1.0.0
```

## Testing

### Backend Tests

```bash
cd backend
pytest
```

### Frontend Tests

```bash
cd frontend
npm test
```