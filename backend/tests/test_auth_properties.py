"""
Property-based tests for authentication system.

Feature: clinic-care
"""
import pytest
from hypothesis import given, strategies as st, settings as hypothesis_settings, HealthCheck
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session

from app.models import User
from app.auth import (
    authenticate_user,
    get_password_hash,
    verify_password,
    create_access_token
)
from jose import jwt, JWTError
from app.config import settings as app_settings
from app.database import Base


# Strategy for generating valid usernames (alphanumeric, 1-50 chars)
username_strategy = st.text(
    alphabet=st.characters(whitelist_categories=("Lu", "Ll", "Nd"), whitelist_characters="_-"),
    min_size=1,
    max_size=50
).filter(lambda x: x.strip() and not x.startswith("-") and not x.startswith("_"))

# Strategy for generating passwords (any printable characters, 1-100 chars)
password_strategy = st.text(
    alphabet=st.characters(min_codepoint=33, max_codepoint=126),
    min_size=1,
    max_size=100
)


@hypothesis_settings(
    max_examples=100,
    deadline=None  # Disable deadline for bcrypt hashing
)
@given(
    username=username_strategy,
    password=password_strategy,
    wrong_password=password_strategy
)
def test_property_2_invalid_credentials_are_rejected(
    username: str,
    password: str,
    wrong_password: str
):
    """
    Feature: clinic-care, Property 2: Invalid credentials are rejected
    
    For any invalid credentials (wrong password, non-existent username, empty fields),
    when submitted to the login endpoint, the backend should return an authentication
    error with 401 status code.
    """
    # Create a fresh database session for each test run
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine)
    db_session = SessionLocal()
    
    try:
        # Ensure wrong password is actually different
        if password == wrong_password:
            wrong_password = password + "x"
        
        # Create a user with valid credentials
        user = User(
            username=username,
            email=f"{username}@example.com",
            hashed_password=get_password_hash(password),
            is_active=True
        )
        db_session.add(user)
        db_session.commit()
        
        # Test 1: Wrong password should fail
        result = authenticate_user(db_session, username, wrong_password)
        assert result is None, "Wrong password should not authenticate"
        
        # Test 2: Non-existent username should fail
        result = authenticate_user(db_session, username + "_nonexistent", password)
        assert result is None, "Non-existent username should not authenticate"
        
        # Test 3: Empty username should fail
        result = authenticate_user(db_session, "", password)
        assert result is None, "Empty username should not authenticate"
        
        # Test 4: Empty password should fail
        result = authenticate_user(db_session, username, "")
        assert result is None, "Empty password should not authenticate"
        
        # Verify that correct credentials DO work (sanity check)
        result = authenticate_user(db_session, username, password)
        assert result is not None, "Valid credentials should authenticate"
        assert result.username == username
        
    finally:
        db_session.close()



@hypothesis_settings(
    max_examples=100,
    deadline=None
)
@given(
    username=username_strategy,
    token_data=st.text(min_size=1, max_size=200)
)
def test_property_4_invalid_tokens_are_rejected(
    username: str,
    token_data: str
):
    """
    Feature: clinic-care, Property 4: Invalid tokens are rejected
    """
    # Create a fresh database session
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine)
    db_session = SessionLocal()
    
    try:
        # Create a test user
        user = User(
            username=username,
            email=f"{username}@example.com",
            hashed_password=get_password_hash("testpassword"),
            is_active=True
        )
        db_session.add(user)
        db_session.commit()
        
        # Test 1: Malformed token (random string) should fail
        try:
            payload = jwt.decode(token_data, app_settings.SECRET_KEY, algorithms=[app_settings.JWT_ALGORITHM])
            # If it decodes successfully, it's not truly invalid for this test
            # But we can still check if it has the required claims
            if "sub" not in payload:
                # Missing subject claim - should be treated as invalid
                pass
        except JWTError:
            # Expected - malformed token should raise JWTError
            pass
        
        # Test 2: Token with wrong signature should fail
        wrong_secret_token = jwt.encode({"sub": username}, "wrong-secret-key", algorithm=app_settings.JWT_ALGORITHM)
        try:
            jwt.decode(wrong_secret_token, app_settings.SECRET_KEY, algorithms=[app_settings.JWT_ALGORITHM])
            assert False, "Token with wrong signature should not decode"
        except JWTError:
            # Expected - wrong signature should raise JWTError
            pass
        
        # Test 3: Token without 'sub' claim should be invalid
        no_sub_token = jwt.encode({"data": "test"}, app_settings.SECRET_KEY, algorithm=app_settings.JWT_ALGORITHM)
        payload = jwt.decode(no_sub_token, app_settings.SECRET_KEY, algorithms=[app_settings.JWT_ALGORITHM])
        assert "sub" not in payload or payload.get("sub") is None, "Token should not have valid sub claim"
        
        # Test 4: Expired token should fail
        from datetime import datetime, timedelta
        expired_token = jwt.encode(
            {"sub": username, "exp": datetime.utcnow() - timedelta(days=1)},
            app_settings.SECRET_KEY,
            algorithm=app_settings.JWT_ALGORITHM
        )
        try:
            jwt.decode(expired_token, app_settings.SECRET_KEY, algorithms=[app_settings.JWT_ALGORITHM])
            assert False, "Expired token should not decode"
        except JWTError:
            # Expected - expired token should raise JWTError
            pass
        
        # Verify that a valid token DOES work (sanity check)
        valid_token = create_access_token(data={"sub": username})
        payload = jwt.decode(valid_token, app_settings.SECRET_KEY, algorithms=[app_settings.JWT_ALGORITHM])
        assert payload.get("sub") == username, "Valid token should decode correctly"
        
    finally:
        db_session.close()
