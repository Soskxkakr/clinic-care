"""
CRUD operations for ClinicCare EMR system.
"""
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.models import DiagnosisCode, Consultation


def search_diagnosis_codes(db: Session, search_term: str) -> list[DiagnosisCode]:
    """
    Search diagnosis codes by code or description using case-insensitive matching.
    """
    if not search_term:
        return []
    
    # Escape SQL wildcard and escape characters to treat them as literals
    # Order matters: escape backslash first, then wildcards
    escaped_term = search_term.replace('\\', r'\\').replace('%', r'\%').replace('_', r'\_')
    
    # Use ILIKE for case-insensitive pattern matching
    search_pattern = f"%{escaped_term}%"
    
    results = db.query(DiagnosisCode).filter(
        or_(
            DiagnosisCode.code.ilike(search_pattern, escape='\\'),
            DiagnosisCode.description.ilike(search_pattern, escape='\\')
        )
    ).all()
    
    return results


def get_diagnosis_codes_by_ids(db: Session, ids: list[int]) -> list[DiagnosisCode]:
    """
    Retrieve diagnosis codes by their IDs for validation.
    """
    if not ids:
        return []
    
    results = db.query(DiagnosisCode).filter(
        DiagnosisCode.id.in_(ids)
    ).all()
    
    return results


def create_consultation(
    db: Session,
    patient_name: str,
    notes: str,
    diagnosis_code_ids: list[int],
    user_id: int
) -> Consultation:
    """
    Create a new consultation with associated diagnosis codes.
    """
    # Retrieve diagnosis codes
    diagnosis_codes = get_diagnosis_codes_by_ids(db, diagnosis_code_ids)
    
    # Create consultation with automatic timestamp
    consultation = Consultation(
        patient_name=patient_name,
        notes=notes,
        user_id=user_id,
        created_date=datetime.utcnow()
    )
    
    # Associate diagnosis codes
    consultation.diagnosis_codes = diagnosis_codes
    
    # Save to database
    db.add(consultation)
    db.commit()
    db.refresh(consultation)
    
    return consultation


def get_all_consultations(db: Session, user_id: int) -> list[Consultation]:
    """
    Retrieve all consultations for a user with related diagnosis codes.
    """
    consultations = db.query(Consultation).filter(
        Consultation.user_id == user_id
    ).order_by(Consultation.created_date.desc()).all()
    
    return consultations
