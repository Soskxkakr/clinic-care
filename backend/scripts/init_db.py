"""
Database initialization script for ClinicCare EMR System.
Creates tables and populates initial data including:
- Hard-coded admin user (username: admin, password: admin123)
- Random 100 ICD-10 diagnosis codes
"""

import sys
from pathlib import Path

# Add parent directory to path to import app modules
sys.path.append(str(Path(__file__).parent.parent))

from sqlalchemy import create_engine, Column, Integer, String, Text, Boolean, DateTime, Table, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from passlib.context import CryptContext
from datetime import datetime

# Database configuration
DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/clinic_care"

# Create engine and session
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Define models
consultation_diagnosis_codes = Table(
    'consultation_diagnosis_codes',
    Base.metadata,
    Column('consultation_id', Integer, ForeignKey('consultations.id', ondelete='CASCADE'), primary_key=True),
    Column('diagnosis_code_id', Integer, ForeignKey('diagnosis_codes.id'), primary_key=True)
)

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)

class DiagnosisCode(Base):
    __tablename__ = "diagnosis_codes"
    
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=False, index=True)

class Consultation(Base):
    __tablename__ = "consultations"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_name = Column(String(200), nullable=False)
    notes = Column(Text, nullable=False)
    created_date = Column(DateTime, default=datetime.utcnow, index=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False, index=True)
    
    diagnosis_codes = relationship('DiagnosisCode', secondary=consultation_diagnosis_codes, backref='consultations')

# Random 100 ICD-10 codes
ICD10_CODES = [
    ("A09", "Infectious gastroenteritis and colitis, unspecified"),
    ("B34.9", "Viral infection, unspecified"),
    ("E11.9", "Type 2 diabetes mellitus without complications"),
    ("E11.65", "Type 2 diabetes mellitus with hyperglycemia"),
    ("E78.5", "Hyperlipidemia, unspecified"),
    ("E66.9", "Obesity, unspecified"),
    ("E03.9", "Hypothyroidism, unspecified"),
    ("E55.9", "Vitamin D deficiency, unspecified"),
    ("E86.0", "Dehydration"),
    ("F41.9", "Anxiety disorder, unspecified"),
    ("F32.9", "Major depressive disorder, single episode, unspecified"),
    ("F33.9", "Major depressive disorder, recurrent, unspecified"),
    ("F51.9", "Sleep disorder, unspecified"),
    ("G43.909", "Migraine, unspecified, not intractable, without status migrainosus"),
    ("G44.1", "Vascular headache, not elsewhere classified"),
    ("G47.00", "Insomnia, unspecified"),
    ("G89.29", "Other chronic pain"),
    ("H10.9", "Conjunctivitis, unspecified"),
    ("H66.90", "Otitis media, unspecified, unspecified ear"),
    ("H65.90", "Unspecified nonsuppurative otitis media, unspecified ear"),
    ("I10", "Essential (primary) hypertension"),
    ("I25.10", "Atherosclerotic heart disease of native coronary artery without angina pectoris"),
    ("I48.91", "Unspecified atrial fibrillation"),
    ("I50.9", "Heart failure, unspecified"),
    ("I73.9", "Peripheral vascular disease, unspecified"),
    ("J00", "Acute nasopharyngitis [common cold]"),
    ("J01.90", "Acute sinusitis, unspecified"),
    ("J02.9", "Acute pharyngitis, unspecified"),
    ("J06.9", "Acute upper respiratory infection, unspecified"),
    ("J18.9", "Pneumonia, unspecified organism"),
    ("J20.9", "Acute bronchitis, unspecified"),
    ("J30.9", "Allergic rhinitis, unspecified"),
    ("J40", "Bronchitis, not specified as acute or chronic"),
    ("J44.0", "Chronic obstructive pulmonary disease with acute lower respiratory infection"),
    ("J44.9", "Chronic obstructive pulmonary disease, unspecified"),
    ("J45.909", "Unspecified asthma, uncomplicated"),
    ("K21.9", "Gastro-esophageal reflux disease without esophagitis"),
    ("K29.70", "Gastritis, unspecified, without bleeding"),
    ("K30", "Functional dyspepsia"),
    ("K52.9", "Noninfective gastroenteritis and colitis, unspecified"),
    ("K58.9", "Irritable bowel syndrome without diarrhea"),
    ("K59.00", "Constipation, unspecified"),
    ("K76.0", "Fatty (change of) liver, not elsewhere classified"),
    ("K80.20", "Calculus of gallbladder without cholecystitis without obstruction"),
    ("L02.91", "Cutaneous abscess, unspecified"),
    ("L03.90", "Cellulitis, unspecified"),
    ("L20.9", "Atopic dermatitis, unspecified"),
    ("L30.9", "Dermatitis, unspecified"),
    ("L50.9", "Urticaria, unspecified"),
    ("L60.0", "Ingrowing nail"),
    ("L70.0", "Acne vulgaris"),
    ("M10.9", "Gout, unspecified"),
    ("M15.9", "Polyosteoarthritis, unspecified"),
    ("M17.9", "Osteoarthritis of knee, unspecified"),
    ("M19.90", "Unspecified osteoarthritis, unspecified site"),
    ("M25.50", "Pain in unspecified joint"),
    ("M54.2", "Cervicalgia"),
    ("M54.5", "Low back pain"),
    ("M54.9", "Dorsalgia, unspecified"),
    ("M62.830", "Muscle spasm of back"),
    ("M79.1", "Myalgia"),
    ("M79.3", "Panniculitis, unspecified"),
    ("N18.9", "Chronic kidney disease, unspecified"),
    ("N30.00", "Acute cystitis without hematuria"),
    ("N39.0", "Urinary tract infection, site not specified"),
    ("N40.0", "Benign prostatic hyperplasia without lower urinary tract symptoms"),
    ("N76.0", "Acute vaginitis"),
    ("N94.6", "Dysmenorrhea, unspecified"),
    ("N95.1", "Menopausal and female climacteric states"),
    ("R05.9", "Cough, unspecified"),
    ("R06.00", "Dyspnea, unspecified"),
    ("R06.02", "Shortness of breath"),
    ("R07.9", "Chest pain, unspecified"),
    ("R10.9", "Unspecified abdominal pain"),
    ("R11.0", "Nausea"),
    ("R11.2", "Nausea with vomiting, unspecified"),
    ("R19.7", "Diarrhea, unspecified"),
    ("R21", "Rash and other nonspecific skin eruption"),
    ("R42", "Dizziness and giddiness"),
    ("R50.9", "Fever, unspecified"),
    ("R51.9", "Headache, unspecified"),
    ("R53.83", "Other fatigue"),
    ("R60.9", "Edema, unspecified"),
    ("R63.4", "Abnormal weight loss"),
    ("R73.09", "Other prediabetes"),
    ("S06.0X0A", "Concussion without loss of consciousness, initial encounter"),
    ("S93.400A", "Sprain of unspecified ligament of right ankle, initial encounter"),
    ("T14.90XA", "Injury, unspecified, initial encounter"),
    ("T78.40XA", "Allergy, unspecified, initial encounter"),
    ("Z00.00", "Encounter for general adult medical examination without abnormal findings"),
    ("Z01.419", "Encounter for gynecological examination (general) (routine) without abnormal findings"),
    ("Z12.11", "Encounter for screening for malignant neoplasm of colon"),
    ("Z13.1", "Encounter for screening for diabetes mellitus"),
    ("Z23", "Encounter for immunization"),
    ("Z79.4", "Long term (current) use of insulin"),
    ("Z79.84", "Long term (current) use of oral hypoglycemic drugs"),
    ("Z86.73", "Personal history of transient ischemic attack (TIA), and cerebral infarction without residual deficits"),
    ("Z87.891", "Personal history of nicotine dependence"),
    ("Z88.0", "Allergy status to penicillin"),
    ("Z88.1", "Allergy status to other antibiotic agents"),
]

def init_database():
    """Initialize database with tables and seed data."""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("✓ Tables created successfully")
    
    db = SessionLocal()
    try:
        # Create admin user
        print("\nCreating admin user...")
        hashed_password = pwd_context.hash("admin123")
        admin_user = User(
            username="admin",
            email="admin@cliniccare.com",
            hashed_password=hashed_password,
            is_active=True
        )
        db.add(admin_user)
        db.commit()
        print("✓ Admin user created (username: admin, password: admin123)")
        
        # Populate ICD-10 codes
        print(f"\nPopulating {len(ICD10_CODES)} ICD-10 diagnosis codes...")
        for code, description in ICD10_CODES:
            diagnosis_code = DiagnosisCode(code=code, description=description)
            db.add(diagnosis_code)
        
        db.commit()
        print(f"✓ {len(ICD10_CODES)} ICD-10 codes added successfully")
        
        print("\n" + "="*50)
        print("Database initialization completed successfully!")
        print("="*50)
        print("\nDatabase connection: postgresql://postgres:postgres@localhost:5432/clinic_care")
        print("Admin credentials: username=admin, password=admin123")
        
    except Exception as e:
        print(f"\n✗ Error during initialization: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    init_database()
