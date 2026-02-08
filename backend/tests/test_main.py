"""
Tests for main application setup and configuration.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import SQLAlchemyError

from app.main import app

client = TestClient(app)


def test_app_creation():
    """Test that the FastAPI app is created with correct configuration."""
    assert app.title == "ClinicCare EMR API"
    assert app.version == "1.0.0"


def test_root_endpoint():
    """Test the root health check endpoint."""
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "ClinicCare EMR API is running"}


def test_health_check_endpoint():
    """Test the health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "ClinicCare EMR API"
    assert data["version"] == "1.0.0"


def test_routers_registered():
    """Test that all routers are registered."""
    routes = [route.path for route in app.routes if hasattr(route, 'path')]
    
    # Check authentication routes
    assert "/api/login" in routes
    
    # Check diagnosis routes
    assert "/api/diagnosis" in routes
    
    # Check consultation routes
    assert "/api/consultation" in routes


def test_cors_middleware_configured():
    """Test that CORS middleware is configured."""
    # Check middleware is present
    middleware_classes = [m.cls.__name__ for m in app.user_middleware]
    assert "CORSMiddleware" in middleware_classes


def test_sqlalchemy_exception_handler():
    """Test that SQLAlchemy exceptions are handled globally."""
    # Check that the exception handler is registered
    from sqlalchemy.exc import SQLAlchemyError
    assert SQLAlchemyError in app.exception_handlers


def test_openapi_docs_available():
    """Test that OpenAPI documentation is available."""
    response = client.get("/docs")
    assert response.status_code == 200
    
    response = client.get("/openapi.json")
    assert response.status_code == 200
    openapi_schema = response.json()
    assert openapi_schema["info"]["title"] == "ClinicCare EMR API"
