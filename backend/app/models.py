"""
SQLAlchemy database models for ClinicCare EMR system.
"""
from datetime import datetime
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Boolean,
    DateTime,
    ForeignKey,
    Table,
    Index
)
from sqlalchemy.orm import relationship

from app.database import Base


# Many-to-many association table for consultations and diagnosis codes
consultation_diagnosis_codes = Table(
    'consultation_diagnosis_codes',
    Base.metadata,
    Column('consultation_id', Integer, ForeignKey('consultations.id', ondelete='CASCADE'), primary_key=True),
    Column('diagnosis_code_id', Integer, ForeignKey('diagnosis_codes.id'), primary_key=True)
)


class User(Base):
    """
    User model representing healthcare providers who use the system.
    """
    __tablename__ = 'users'
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    
    # Relationship to consultations
    consultations = relationship('Consultation', back_populates='user', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f"<User(id={self.id}, username='{self.username}', email='{self.email}')>"


class DiagnosisCode(Base):
    """
    DiagnosisCode model representing ICD-10 diagnostic codes.
    """
    __tablename__ = 'diagnosis_codes'
    
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=False)
    
    consultations = relationship(
        'Consultation',
        secondary=consultation_diagnosis_codes,
        back_populates='diagnosis_codes'
    )
    
    __table_args__ = (
        Index('idx_diagnosis_description', 'description'),
    )
    
    def __repr__(self):
        return f"<DiagnosisCode(id={self.id}, code='{self.code}', description='{self.description[:50]}...')>"


class Consultation(Base):
    """
    Consultation model representing patient visit records.
    """
    __tablename__ = 'consultations'
    
    id = Column(Integer, primary_key=True, index=True)
    patient_name = Column(String(200), nullable=False)
    notes = Column(Text, nullable=False)
    created_date = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False, index=True)
    
    # Relationships
    user = relationship('User', back_populates='consultations')
    diagnosis_codes = relationship(
        'DiagnosisCode',
        secondary=consultation_diagnosis_codes,
        back_populates='consultations'
    )
    
    def __repr__(self):
        return f"<Consultation(id={self.id}, patient_name='{self.patient_name}', created_date={self.created_date})>"
