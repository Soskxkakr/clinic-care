"""
Pydantic schemas for request/response validation.
"""
from datetime import datetime
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    username: str = Field(..., description="Username for authentication")
    password: str = Field(..., description="Password for authentication")


class Token(BaseModel):
    access_token: str = Field(..., description="JWT access token")
    token_type: str = Field(default="bearer", description="Token type (always 'bearer')")


class DiagnosisCodeResponse(BaseModel):
    """
    Schema for diagnosis code response.
    """
    id: int = Field(..., description="Unique identifier for the diagnosis code")
    code: str = Field(..., description="ICD-10 diagnosis code")
    description: str = Field(..., description="Description of the diagnosis code")
    
    class Config:
        from_attributes = True  # Enable ORM mode for SQLAlchemy models



class ConsultationCreate(BaseModel):
    patient_name: str = Field(..., min_length=1, max_length=200, description="Name of the patient")
    notes: str = Field(..., min_length=1, description="Consultation notes")
    diagnosis_code_ids: list[int] = Field(..., min_length=1, description="List of diagnosis code IDs (at least one required)")


class ConsultationResponse(BaseModel):
    id: int = Field(..., description="Unique identifier for the consultation")
    patient_name: str = Field(..., description="Name of the patient")
    notes: str = Field(..., description="Consultation notes")
    created_date: datetime = Field(..., description="Timestamp when consultation was created")
    diagnosis_codes: list[DiagnosisCodeResponse] = Field(..., description="List of associated diagnosis codes")
    
    class Config:
        from_attributes = True  # Enable ORM mode for SQLAlchemy models
