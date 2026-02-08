"""
Main FastAPI application for ClinicCare EMR system.
"""
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.config import settings
from app.database import engine
from app.routers import auth, consultation, diagnosis

app = FastAPI(
    title=settings.API_TITLE,
    version=settings.API_VERSION,
    description="Electronic Medical Records system for managing patient consultations with ICD-10 diagnosis codes"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Vite dev server default port
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router, prefix="/api")
app.include_router(diagnosis.router, prefix="/api")
app.include_router(consultation.router, prefix="/api")

# Global exception handler for database errors
@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Database error occurred"}
    )

@app.on_event("startup")
async def startup_event():
    try:
        # Test database connection
        with engine.connect() as connection:
            print("[OK] Database connection successful")
    except Exception as e:
        print(f"[ERROR] Database connection failed: {e}")
        raise


# Root endpoint for health check
@app.get("/")
async def root():
    """
    Root endpoint for API health check.
    
    Returns:
        dict: Simple message indicating API is running
    """
    return {"message": "ClinicCare EMR API is running"}


# Health check endpoint
@app.get("/health")
async def health_check():
    """
    Health check endpoint for monitoring.
    
    Returns:
        dict: Status information about the API
    """
    return {
        "status": "healthy",
        "service": settings.API_TITLE,
        "version": settings.API_VERSION
    }
