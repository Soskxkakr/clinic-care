"""
Unit tests for authentication edge cases.

Feature: clinic-care
"""
import pytest
from datetime import datetime, timedelta
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from jose import jwt, JWTError

from app.models import User
from app.auth import (
    authenticate_user,
    get_password_hash,
    verify_password,
    create_access_token
)
from app.config import settings
from app.database import Base


@pytest.fixture
def db_session():
    """Create a test database session."""
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine)
    session = SessionLocal()
    
    yield session
    
    session.close()


@pytest.fixture
def test_user(db_session):
    """Create a test user."""
    user = User(
        username="testuser",
        email="test@example.com",
        hashed_password=get_password_hash("testpassword123"),
        is_active=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def test_empty_username(db_session, test_user):
    """
    Test that empty username is rejected.
    """
    result = authenticate_user(db_session, "", "testpassword123")
    assert result is None, "Empty username should not authenticate"


def test_empty_password(db_session, test_user):
    """
    Test that empty password is rejected.
    """
    result = authenticate_user(db_session, "testuser", "")
    assert result is None, "Empty password should not authenticate"


def test_both_empty_credentials(db_session):
    """
    Test that both empty username and password are rejected.
    """
    result = authenticate_user(db_session, "", "")
    assert result is None, "Empty credentials should not authenticate"


def test_sql_injection_in_username(db_session, test_user):
    """
    Test that SQL injection attempts in username are safely handled.
    """
    # Common SQL injection patterns
    injection_attempts = [
        "' OR '1'='1",
        "admin'--",
        "' OR 1=1--",
        "admin' OR '1'='1'--",
        "'; DROP TABLE users;--",
    ]
    
    for injection in injection_attempts:
        result = authenticate_user(db_session, injection, "testpassword123")
        assert result is None, f"SQL injection attempt '{injection}' should not authenticate"


def test_sql_injection_in_password(db_session, test_user):
    """
    Test that SQL injection attempts in password are safely handled.
    """
    # Common SQL injection patterns
    injection_attempts = [
        "' OR '1'='1",
        "password'--",
        "' OR 1=1--",
    ]
    
    for injection in injection_attempts:
        result = authenticate_user(db_session, "testuser", injection)
        assert result is None, f"SQL injection attempt in password should not authenticate"


def test_token_expiration():
    """
    Test that expired tokens are properly rejected.
    """
    # Create an expired token
    expired_token = jwt.encode(
        {
            "sub": "testuser",
            "exp": datetime.utcnow() - timedelta(days=1)
        },
        settings.SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )
    
    # Attempt to decode the expired token
    with pytest.raises(JWTError):
        jwt.decode(expired_token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])


def test_token_with_custom_expiration():
    """
    Test that tokens with custom expiration are created correctly.
    """
    custom_expiration = timedelta(hours=1)
    before_creation = datetime.utcnow().replace(microsecond=0)
    token = create_access_token(data={"sub": "testuser"}, expires_delta=custom_expiration)
    after_creation = datetime.utcnow().replace(microsecond=0)
    
    # Decode and verify the token
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    
    assert payload["sub"] == "testuser"
    assert "exp" in payload
    
    # Verify expiration is in the future and within reasonable range
    exp_time = datetime.utcfromtimestamp(payload["exp"])
    expected_min = before_creation + custom_expiration - timedelta(seconds=1)
    expected_max = after_creation + custom_expiration + timedelta(seconds=5)
    
    assert exp_time >= expected_min, "Token expiration should be at least 1 hour from creation"
    assert exp_time <= expected_max, "Token expiration should not be more than 1 hour + 5 seconds from creation"


def test_token_default_expiration():
    """
    Test that tokens use default 30-day expiration when not specified.
    """
    before_creation = datetime.utcnow().replace(microsecond=0)
    token = create_access_token(data={"sub": "testuser"})
    after_creation = datetime.utcnow().replace(microsecond=0)
    
    # Decode and verify the token
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    
    assert payload["sub"] == "testuser"
    assert "exp" in payload
    
    # Verify expiration is in the future and within reasonable range
    exp_time = datetime.utcfromtimestamp(payload["exp"])
    expected_min = before_creation + timedelta(days=settings.ACCESS_TOKEN_EXPIRE_DAYS) - timedelta(seconds=1)
    expected_max = after_creation + timedelta(days=settings.ACCESS_TOKEN_EXPIRE_DAYS) + timedelta(seconds=5)
    
    assert exp_time >= expected_min, f"Token expiration should be at least {settings.ACCESS_TOKEN_EXPIRE_DAYS} days from creation"
    assert exp_time <= expected_max, f"Token expiration should not be more than {settings.ACCESS_TOKEN_EXPIRE_DAYS} days + 5 seconds from creation"


def test_inactive_user_cannot_authenticate(db_session):
    """
    Test that inactive users cannot authenticate.
    """
    # Create an inactive user
    inactive_user = User(
        username="inactiveuser",
        email="inactive@example.com",
        hashed_password=get_password_hash("password123"),
        is_active=False
    )
    db_session.add(inactive_user)
    db_session.commit()
    
    # Attempt to authenticate
    result = authenticate_user(db_session, "inactiveuser", "password123")
    assert result is None, "Inactive user should not authenticate"


def test_password_hashing_is_secure():
    """
    Test that password hashing produces different hashes for same password.
    """
    password = "testpassword123"
    
    # Hash the same password twice
    hash1 = get_password_hash(password)
    hash2 = get_password_hash(password)
    
    # Hashes should be different (bcrypt uses salt)
    assert hash1 != hash2, "Password hashes should be different due to salt"
    
    # But both should verify correctly
    assert verify_password(password, hash1), "First hash should verify"
    assert verify_password(password, hash2), "Second hash should verify"


def test_wrong_password_does_not_verify():
    """
    Test that wrong password fails verification.
    """
    password = "correctpassword"
    wrong_password = "wrongpassword"
    
    hashed = get_password_hash(password)
    
    assert verify_password(password, hashed), "Correct password should verify"
    assert not verify_password(wrong_password, hashed), "Wrong password should not verify"


def test_case_sensitive_username(db_session, test_user):
    """
    Test that username authentication is case-sensitive.
    """
    # Try with different case
    result = authenticate_user(db_session, "TESTUSER", "testpassword123")
    assert result is None, "Username should be case-sensitive"
    
    # Correct case should work
    result = authenticate_user(db_session, "testuser", "testpassword123")
    assert result is not None, "Correct username case should authenticate"


def test_whitespace_in_credentials(db_session, test_user):
    """
    Test that whitespace in credentials is not trimmed.
    """
    # Username with leading/trailing spaces should not match
    result = authenticate_user(db_session, " testuser ", "testpassword123")
    assert result is None, "Username with whitespace should not authenticate"
    
    # Password with spaces should not match
    result = authenticate_user(db_session, "testuser", " testpassword123 ")
    assert result is None, "Password with whitespace should not authenticate"
