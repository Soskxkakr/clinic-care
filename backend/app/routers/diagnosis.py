"""
Diagnosis code router for search endpoint.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.crud import search_diagnosis_codes
from app.database import get_db
from app.models import User
from app.schemas import DiagnosisCodeResponse

router = APIRouter(tags=["diagnosis"])


@router.get("/diagnosis", response_model=list[DiagnosisCodeResponse])
async def search_diagnosis(
    search: str = Query(..., min_length=1, description="Search term for diagnosis codes"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Search for diagnosis codes by code or description.
    
    Requires authentication. Searches both the code field and description field
    using case-insensitive matching.
    
    Args:
        search: Search term to match against code or description
        db: Database session
        current_user: Authenticated user (from JWT token)
        
    Returns:
        List[DiagnosisCodeResponse]: List of matching diagnosis codes (empty if no matches)
    """
    results = search_diagnosis_codes(db, search)
    return results
