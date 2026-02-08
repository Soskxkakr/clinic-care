"""
Consultation router for creating and retrieving consultations.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.crud import create_consultation, get_all_consultations, get_diagnosis_codes_by_ids
from app.database import get_db
from app.models import User
from app.schemas import ConsultationCreate, ConsultationResponse

router = APIRouter(tags=["consultation"])


@router.post("/consultation", response_model=ConsultationResponse, status_code=status.HTTP_201_CREATED)
async def create_new_consultation(
    consultation_data: ConsultationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a new consultation with diagnosis codes.
    
    Requires authentication. Validates that all diagnosis code IDs exist
    before creating the consultation.
    
    Args:
        consultation_data: Consultation data including patient name, notes, and diagnosis code IDs
        db: Database session
        current_user: Authenticated user (from JWT token)
        
    Returns:
        ConsultationResponse: Created consultation with associated diagnosis codes
        
    Raises:
        HTTPException 400: If any diagnosis code IDs are invalid
        HTTPException 422: If validation fails (handled by Pydantic)
    """
    # Validate that all diagnosis code IDs exist
    diagnosis_codes = get_diagnosis_codes_by_ids(db, consultation_data.diagnosis_code_ids)
    
    if len(diagnosis_codes) != len(consultation_data.diagnosis_code_ids):
        # Find which IDs are invalid
        found_ids = {code.id for code in diagnosis_codes}
        invalid_ids = [id for id in consultation_data.diagnosis_code_ids if id not in found_ids]
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid diagnosis code IDs: {invalid_ids}"
        )
    
    # Create consultation
    consultation = create_consultation(
        db=db,
        patient_name=consultation_data.patient_name,
        notes=consultation_data.notes,
        diagnosis_code_ids=consultation_data.diagnosis_code_ids,
        user_id=current_user.id
    )
    
    return consultation


@router.get("/consultation", response_model=list[ConsultationResponse])
async def get_consultations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve all consultations for the authenticated user.
    
    Requires authentication. Returns consultations with associated diagnosis codes.
    
    Args:
        db: Database session
        current_user: Authenticated user (from JWT token)
        
    Returns:
        List[ConsultationResponse]: List of consultations (empty if none exist)
    """
    consultations = get_all_consultations(db, current_user.id)
    return consultations
