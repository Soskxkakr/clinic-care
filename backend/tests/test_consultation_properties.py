"""
Property-based tests for consultation management.

Feature: clinic-care
"""
import pytest
from datetime import datetime, timedelta
from hypothesis import given, strategies as st, settings as hypothesis_settings
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.models import User, DiagnosisCode, Consultation
from app.auth import get_password_hash
from app.crud import create_consultation, get_all_consultations
from app.database import Base


# Strategies for generating test data
patient_name_strategy = st.text(min_size=1, max_size=200).filter(lambda x: x.strip())
notes_strategy = st.text(min_size=1, max_size=1000).filter(lambda x: x.strip())
username_strategy = st.text(
    alphabet=st.characters(whitelist_categories=("Lu", "Ll", "Nd"), whitelist_characters="_-"),
    min_size=1,
    max_size=50
).filter(lambda x: x.strip() and not x.startswith("-") and not x.startswith("_"))


@hypothesis_settings(
    max_examples=100,
    deadline=None
)
@given(
    patient_name=patient_name_strategy,
    notes=notes_strategy,
    username=username_strategy,
    num_diagnosis_codes=st.integers(min_value=1, max_value=5)
)
def test_property_7_valid_consultations_saved_with_timestamps(
    patient_name: str,
    notes: str,
    username: str,
    num_diagnosis_codes: int
):
    """
    Feature: clinic-care, Property 7: Valid consultations are saved with timestamps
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
        db_session.refresh(user)
        
        # Create diagnosis codes
        diagnosis_codes = []
        for i in range(num_diagnosis_codes):
            code = DiagnosisCode(
                code=f"A{i:02d}.{i}",
                description=f"Test diagnosis {i}"
            )
            db_session.add(code)
            diagnosis_codes.append(code)
        db_session.commit()
        
        # Get diagnosis code IDs
        diagnosis_code_ids = [code.id for code in diagnosis_codes]
        
        # Record time before creation
        time_before = datetime.utcnow()
        
        # Create consultation
        consultation = create_consultation(
            db=db_session,
            patient_name=patient_name,
            notes=notes,
            diagnosis_code_ids=diagnosis_code_ids,
            user_id=user.id
        )
        
        # Record time after creation
        time_after = datetime.utcnow()
        
        # Verify consultation was saved
        assert consultation.id is not None, "Consultation should have an ID"
        assert consultation.patient_name == patient_name, "Patient name should match"
        assert consultation.notes == notes, "Notes should match"
        assert consultation.user_id == user.id, "User ID should match"
        
        # Verify timestamp was automatically generated
        assert consultation.created_date is not None, "Created date should be set"
        assert isinstance(consultation.created_date, datetime), "Created date should be a datetime"
        
        # Verify timestamp is reasonable (within test execution window)
        assert time_before <= consultation.created_date <= time_after + timedelta(seconds=1), \
            "Created date should be within test execution window"
        
        # Verify consultation can be retrieved from database
        retrieved = db_session.query(Consultation).filter(Consultation.id == consultation.id).first()
        assert retrieved is not None, "Consultation should be retrievable from database"
        assert retrieved.created_date == consultation.created_date, "Timestamp should persist"
        
    finally:
        db_session.close()



@hypothesis_settings(
    max_examples=100,
    deadline=None
)
@given(
    username=username_strategy,
    invalid_type=st.sampled_from(["empty_patient_name", "empty_notes", "no_diagnosis_codes", "invalid_diagnosis_ids"])
)
def test_property_8_invalid_consultation_data_rejected(
    username: str,
    invalid_type: str
):
    """
    Feature: clinic-care, Property 8: Invalid consultation data is rejected with validation errors
    """
    from pydantic import ValidationError
    from app.schemas import ConsultationCreate
    from fastapi import HTTPException
    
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
        db_session.refresh(user)
        
        # Create valid diagnosis codes
        diagnosis_codes = []
        for i in range(3):
            code = DiagnosisCode(
                code=f"A{i:02d}.{i}",
                description=f"Test diagnosis {i}"
            )
            db_session.add(code)
            diagnosis_codes.append(code)
        db_session.commit()
        
        # Get valid diagnosis code IDs
        valid_ids = [code.id for code in diagnosis_codes]
        
        # Prepare invalid consultation data based on type
        validation_should_fail = False
        if invalid_type == "empty_patient_name":
            consultation_data = {
                "patient_name": "",
                "notes": "Valid notes",
                "diagnosis_code_ids": valid_ids
            }
            validation_should_fail = True
        elif invalid_type == "empty_notes":
            consultation_data = {
                "patient_name": "Valid Patient",
                "notes": "",
                "diagnosis_code_ids": valid_ids
            }
            validation_should_fail = True
        elif invalid_type == "no_diagnosis_codes":
            consultation_data = {
                "patient_name": "Valid Patient",
                "notes": "Valid notes",
                "diagnosis_code_ids": []
            }
            validation_should_fail = True
        elif invalid_type == "invalid_diagnosis_ids":
            consultation_data = {
                "patient_name": "Valid Patient",
                "notes": "Valid notes",
                "diagnosis_code_ids": [99999, 88888]  # Non-existent IDs
            }
        
        # Test Pydantic validation
        if validation_should_fail:
            try:
                ConsultationCreate(**consultation_data)
                assert False, f"Validation should fail for {invalid_type}"
            except ValidationError as e:
                # Expected - validation should fail
                assert len(e.errors()) > 0, "Should have validation errors"
        else:
            # For invalid_diagnosis_ids, Pydantic validation passes but business logic should fail
            schema = ConsultationCreate(**consultation_data)
            
            # Test that create_consultation would fail with invalid IDs
            from app.crud import get_diagnosis_codes_by_ids
            found_codes = get_diagnosis_codes_by_ids(db_session, schema.diagnosis_code_ids)
            assert len(found_codes) != len(schema.diagnosis_code_ids), \
                "Invalid diagnosis code IDs should not all be found"
        
    finally:
        db_session.close()



@hypothesis_settings(
    max_examples=100,
    deadline=None
)
@given(
    patient_name=patient_name_strategy,
    notes=notes_strategy,
    username=username_strategy,
    num_diagnosis_codes=st.integers(min_value=1, max_value=10)
)
def test_property_9_consultation_diagnosis_associations_persisted(
    patient_name: str,
    notes: str,
    username: str,
    num_diagnosis_codes: int
):
    """
    Feature: clinic-care, Property 9: Consultation-diagnosis code associations are persisted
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
        db_session.refresh(user)
        
        # Create diagnosis codes
        diagnosis_codes = []
        for i in range(num_diagnosis_codes):
            code = DiagnosisCode(
                code=f"B{i:02d}.{i}",
                description=f"Test diagnosis {i}"
            )
            db_session.add(code)
            diagnosis_codes.append(code)
        db_session.commit()
        
        # Get diagnosis code IDs
        diagnosis_code_ids = [code.id for code in diagnosis_codes]
        
        # Create consultation with diagnosis codes
        consultation = create_consultation(
            db=db_session,
            patient_name=patient_name,
            notes=notes,
            diagnosis_code_ids=diagnosis_code_ids,
            user_id=user.id
        )
        
        # Verify all diagnosis codes are associated
        assert len(consultation.diagnosis_codes) == num_diagnosis_codes, \
            f"Should have {num_diagnosis_codes} diagnosis codes associated"
        
        # Verify the correct diagnosis codes are associated
        associated_ids = {code.id for code in consultation.diagnosis_codes}
        expected_ids = set(diagnosis_code_ids)
        assert associated_ids == expected_ids, \
            "Associated diagnosis code IDs should match the provided IDs"
        
        # Verify associations persist in database
        db_session.expire_all()  # Clear session cache
        retrieved = db_session.query(Consultation).filter(Consultation.id == consultation.id).first()
        assert retrieved is not None, "Consultation should be retrievable"
        assert len(retrieved.diagnosis_codes) == num_diagnosis_codes, \
            "Diagnosis code associations should persist"
        
        retrieved_ids = {code.id for code in retrieved.diagnosis_codes}
        assert retrieved_ids == expected_ids, \
            "Retrieved diagnosis code IDs should match original"
        
        # Verify each diagnosis code has correct data
        for code in retrieved.diagnosis_codes:
            assert code.id in expected_ids, "Code ID should be in expected set"
            assert code.code.startswith("B"), "Code should have correct prefix"
            assert "Test diagnosis" in code.description, "Description should be correct"
        
    finally:
        db_session.close()



@hypothesis_settings(
    max_examples=100,
    deadline=None
)
@given(
    username=username_strategy,
    num_consultations=st.integers(min_value=1, max_value=5),
    num_diagnosis_codes_per_consultation=st.integers(min_value=1, max_value=3)
)
def test_property_10_consultation_retrieval_returns_complete_data(
    username: str,
    num_consultations: int,
    num_diagnosis_codes_per_consultation: int
):
    """
    Feature: clinic-care, Property 10: Consultation retrieval returns complete data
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
        db_session.refresh(user)
        
        # Create diagnosis codes
        all_diagnosis_codes = []
        for i in range(num_consultations * num_diagnosis_codes_per_consultation):
            code = DiagnosisCode(
                code=f"C{i:02d}.{i}",
                description=f"Test diagnosis {i}"
            )
            db_session.add(code)
            all_diagnosis_codes.append(code)
        db_session.commit()
        
        # Create multiple consultations
        created_consultations = []
        for i in range(num_consultations):
            # Select diagnosis codes for this consultation
            start_idx = i * num_diagnosis_codes_per_consultation
            end_idx = start_idx + num_diagnosis_codes_per_consultation
            diagnosis_code_ids = [code.id for code in all_diagnosis_codes[start_idx:end_idx]]
            
            consultation = create_consultation(
                db=db_session,
                patient_name=f"Patient {i}",
                notes=f"Notes for consultation {i}",
                diagnosis_code_ids=diagnosis_code_ids,
                user_id=user.id
            )
            created_consultations.append(consultation)
        
        # Retrieve all consultations
        retrieved_consultations = get_all_consultations(db_session, user.id)
        
        # Verify correct number of consultations returned
        assert len(retrieved_consultations) == num_consultations, \
            f"Should retrieve {num_consultations} consultations"
        
        # Verify each consultation has complete data
        for consultation in retrieved_consultations:
            # Verify basic fields
            assert consultation.id is not None, "Consultation should have an ID"
            assert consultation.patient_name is not None, "Patient name should be present"
            assert consultation.notes is not None, "Notes should be present"
            assert consultation.user_id == user.id, "User ID should match"
            
            # Verify creation date is present and valid
            assert consultation.created_date is not None, "Created date should be present"
            assert isinstance(consultation.created_date, datetime), \
                "Created date should be a datetime object"
            
            # Verify diagnosis codes are included
            assert len(consultation.diagnosis_codes) == num_diagnosis_codes_per_consultation, \
                f"Should have {num_diagnosis_codes_per_consultation} diagnosis codes"
            
            # Verify each diagnosis code has complete data
            for code in consultation.diagnosis_codes:
                assert code.id is not None, "Diagnosis code should have an ID"
                assert code.code is not None, "Diagnosis code should have a code"
                assert code.description is not None, "Diagnosis code should have a description"
                assert code.code.startswith("C"), "Code should have correct prefix"
        
        # Verify consultations are ordered by created_date descending
        if len(retrieved_consultations) > 1:
            for i in range(len(retrieved_consultations) - 1):
                assert retrieved_consultations[i].created_date >= retrieved_consultations[i + 1].created_date, \
                    "Consultations should be ordered by created_date descending"
        
    finally:
        db_session.close()
