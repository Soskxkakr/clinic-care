"""
Unit tests for consultation management edge cases.
"""
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.models import User, DiagnosisCode, Consultation
from app.auth import get_password_hash
from app.crud import create_consultation, get_all_consultations
from app.database import Base


@pytest.fixture
def db_session():
    """Create a fresh database session for each test."""
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    yield db
    db.close()


@pytest.fixture
def test_user(db_session):
    """Create a test user."""
    user = User(
        username="testuser",
        email="test@example.com",
        hashed_password=get_password_hash("testpassword"),
        is_active=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def test_diagnosis_codes(db_session):
    """Create test diagnosis codes."""
    codes = []
    for i in range(5):
        code = DiagnosisCode(
            code=f"E{i:02d}.{i}",
            description=f"Test diagnosis {i}"
        )
        db_session.add(code)
        codes.append(code)
    db_session.commit()
    return codes


def test_empty_consultation_list(db_session, test_user):
    """
    Test that get_all_consultations returns an empty list when no consultations exist.
    """
    consultations = get_all_consultations(db_session, test_user.id)
    
    assert consultations == [], "Should return empty list when no consultations exist"
    assert isinstance(consultations, list), "Should return a list"


def test_consultation_with_multiple_diagnosis_codes(db_session, test_user, test_diagnosis_codes):
    """
    Test creating and retrieving a consultation with multiple diagnosis codes.
    """
    # Create consultation with all diagnosis codes
    diagnosis_code_ids = [code.id for code in test_diagnosis_codes]
    
    consultation = create_consultation(
        db=db_session,
        patient_name="Test Patient",
        notes="Test notes with multiple diagnosis codes",
        diagnosis_code_ids=diagnosis_code_ids,
        user_id=test_user.id
    )
    
    # Verify all diagnosis codes are associated
    assert len(consultation.diagnosis_codes) == len(test_diagnosis_codes), \
        "Should have all diagnosis codes associated"
    
    # Verify each diagnosis code is correct
    associated_ids = {code.id for code in consultation.diagnosis_codes}
    expected_ids = set(diagnosis_code_ids)
    assert associated_ids == expected_ids, "All diagnosis code IDs should match"
    
    # Retrieve and verify
    retrieved = get_all_consultations(db_session, test_user.id)
    assert len(retrieved) == 1, "Should retrieve one consultation"
    assert len(retrieved[0].diagnosis_codes) == len(test_diagnosis_codes), \
        "Retrieved consultation should have all diagnosis codes"


def test_invalid_diagnosis_code_ids(db_session, test_user, test_diagnosis_codes):
    """
    Test that create_consultation handles invalid diagnosis code IDs gracefully.
    """
    # Mix valid and invalid IDs
    valid_ids = [test_diagnosis_codes[0].id, test_diagnosis_codes[1].id]
    invalid_ids = [99999, 88888]
    mixed_ids = valid_ids + invalid_ids
    
    # Create consultation with mixed IDs
    consultation = create_consultation(
        db=db_session,
        patient_name="Test Patient",
        notes="Test notes with invalid IDs",
        diagnosis_code_ids=mixed_ids,
        user_id=test_user.id
    )
    
    # Verify only valid diagnosis codes are associated
    # The CRUD function uses get_diagnosis_codes_by_ids which only returns valid codes
    assert len(consultation.diagnosis_codes) == len(valid_ids), \
        "Should only associate valid diagnosis codes"
    
    associated_ids = {code.id for code in consultation.diagnosis_codes}
    assert associated_ids == set(valid_ids), "Only valid IDs should be associated"


def test_consultation_ordering(db_session, test_user, test_diagnosis_codes):
    """
    Test that consultations are returned in descending order by created_date.
    """
    import time
    
    # Create multiple consultations with slight delays
    consultations_created = []
    for i in range(3):
        consultation = create_consultation(
            db=db_session,
            patient_name=f"Patient {i}",
            notes=f"Notes {i}",
            diagnosis_code_ids=[test_diagnosis_codes[0].id],
            user_id=test_user.id
        )
        consultations_created.append(consultation)
        time.sleep(0.01)  # Small delay to ensure different timestamps
    
    # Retrieve consultations
    retrieved = get_all_consultations(db_session, test_user.id)
    
    # Verify ordering (most recent first)
    assert len(retrieved) == 3, "Should retrieve all consultations"
    
    # Check that they are ordered by created_date descending
    for i in range(len(retrieved) - 1):
        assert retrieved[i].created_date >= retrieved[i + 1].created_date, \
            "Consultations should be ordered by created_date descending"


def test_consultation_with_single_diagnosis_code(db_session, test_user, test_diagnosis_codes):
    """
    Test creating a consultation with exactly one diagnosis code (minimum required).
    """
    consultation = create_consultation(
        db=db_session,
        patient_name="Test Patient",
        notes="Test notes with single diagnosis code",
        diagnosis_code_ids=[test_diagnosis_codes[0].id],
        user_id=test_user.id
    )
    
    assert len(consultation.diagnosis_codes) == 1, "Should have exactly one diagnosis code"
    assert consultation.diagnosis_codes[0].id == test_diagnosis_codes[0].id, \
        "Diagnosis code ID should match"


def test_multiple_users_consultations_isolated(db_session, test_diagnosis_codes):
    """
    Test that consultations are isolated per user.
    """
    # Create two users
    user1 = User(
        username="user1",
        email="user1@example.com",
        hashed_password=get_password_hash("password1"),
        is_active=True
    )
    user2 = User(
        username="user2",
        email="user2@example.com",
        hashed_password=get_password_hash("password2"),
        is_active=True
    )
    db_session.add(user1)
    db_session.add(user2)
    db_session.commit()
    db_session.refresh(user1)
    db_session.refresh(user2)
    
    # Create consultations for user1
    create_consultation(
        db=db_session,
        patient_name="Patient 1",
        notes="Notes 1",
        diagnosis_code_ids=[test_diagnosis_codes[0].id],
        user_id=user1.id
    )
    create_consultation(
        db=db_session,
        patient_name="Patient 2",
        notes="Notes 2",
        diagnosis_code_ids=[test_diagnosis_codes[1].id],
        user_id=user1.id
    )
    
    # Create consultation for user2
    create_consultation(
        db=db_session,
        patient_name="Patient 3",
        notes="Notes 3",
        diagnosis_code_ids=[test_diagnosis_codes[2].id],
        user_id=user2.id
    )
    
    # Verify user1 sees only their consultations
    user1_consultations = get_all_consultations(db_session, user1.id)
    assert len(user1_consultations) == 2, "User1 should have 2 consultations"
    
    # Verify user2 sees only their consultation
    user2_consultations = get_all_consultations(db_session, user2.id)
    assert len(user2_consultations) == 1, "User2 should have 1 consultation"
    
    # Verify no cross-contamination
    for consultation in user1_consultations:
        assert consultation.user_id == user1.id, "User1 consultations should belong to user1"
    
    for consultation in user2_consultations:
        assert consultation.user_id == user2.id, "User2 consultations should belong to user2"
