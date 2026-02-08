"""
Integration tests for complete user workflows in ClinicCare EMR System.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database import Base, get_db
from app.models import User, DiagnosisCode
from app.auth import get_password_hash


# Test database setup
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_integration.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    """Override database dependency for testing."""
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


@pytest.fixture(scope="function", autouse=True)
def setup_database():
    """Set up test database before each test and tear down after."""
    Base.metadata.create_all(bind=engine)
    
    # Create test user
    db = TestingSessionLocal()
    try:
        test_user = User(
            username="testuser",
            email="test@example.com",
            hashed_password=get_password_hash("testpass123"),
            is_active=True
        )
        db.add(test_user)
        
        # Add some diagnosis codes
        diagnosis_codes = [
            DiagnosisCode(code="E11.9", description="Type 2 diabetes mellitus without complications"),
            DiagnosisCode(code="I10", description="Essential (primary) hypertension"),
            DiagnosisCode(code="J45.909", description="Unspecified asthma, uncomplicated"),
            DiagnosisCode(code="K21.9", description="Gastro-esophageal reflux disease without esophagitis"),
            DiagnosisCode(code="M54.5", description="Low back pain"),
        ]
        for code in diagnosis_codes:
            db.add(code)
        
        db.commit()
    finally:
        db.close()
    
    yield
    
    # Tear down
    Base.metadata.drop_all(bind=engine)


class TestAuthenticationWorkflow:
    """
    Test end-to-end authentication flow.
    """
    
    def test_complete_authentication_flow(self):
        """
        Test complete authentication workflow:
        1. Login with valid credentials
        2. Receive JWT token
        3. Use token to access protected endpoint
        4. Verify token grants access
        """
        # Step 1: Login with valid credentials
        login_response = client.post(
            "/api/login",
            json={"username": "testuser", "password": "testpass123"}
        )
        
        assert login_response.status_code == 200
        assert "access_token" in login_response.json()
        assert login_response.json()["token_type"] == "bearer"
        
        token = login_response.json()["access_token"]
        
        # Step 2: Use token to access protected endpoint
        headers = {"Authorization": f"Bearer {token}"}
        protected_response = client.get("/api/diagnosis?search=diabetes", headers=headers)
        
        assert protected_response.status_code == 200
        # Should not return 401 (unauthorized)
        assert protected_response.json() is not None
    
    def test_authentication_failure_flow(self):
        """
        Test authentication failure handling:
        1. Attempt login with invalid credentials
        2. Verify 401 error is returned
        3. Verify no token is provided
        """
        # Attempt login with wrong password
        login_response = client.post(
            "/api/login",
            json={"username": "testuser", "password": "wrongpassword"}
        )
        
        assert login_response.status_code == 401
        assert "access_token" not in login_response.json()
        assert "detail" in login_response.json()
    
    def test_protected_endpoint_without_token(self):
        """
        Test that protected endpoints reject requests without authentication.
        """
        # Try to access protected endpoint without token
        response = client.get("/api/diagnosis?search=diabetes")
        
        assert response.status_code == 401


class TestConsultationCreationWorkflow:
    """
    Test end-to-end consultation creation flow.
    """
    
    def test_complete_consultation_creation_flow(self):
        """
        Test complete consultation creation workflow:
        1. Login to get authentication token
        2. Search for diagnosis codes
        3. Create consultation with selected codes
        4. Retrieve consultations to verify creation
        5. Verify consultation appears in list with correct data
        """
        # Step 1: Login
        login_response = client.post(
            "/api/login",
            json={"username": "testuser", "password": "testpass123"}
        )
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Step 2: Search for diagnosis codes
        search_response = client.get(
            "/api/diagnosis?search=diabetes",
            headers=headers
        )
        assert search_response.status_code == 200
        diagnosis_codes = search_response.json()
        assert len(diagnosis_codes) > 0
        
        # Step 3: Create consultation with selected codes
        consultation_data = {
            "patient_name": "Jane Smith",
            "notes": "Patient presents with elevated blood sugar levels. Diagnosed with type 2 diabetes.",
            "diagnosis_code_ids": [diagnosis_codes[0]["id"]]
        }
        
        create_response = client.post(
            "/api/consultation",
            headers=headers,
            json=consultation_data
        )
        assert create_response.status_code == 201
        created_consultation = create_response.json()
        assert created_consultation["patient_name"] == "Jane Smith"
        assert len(created_consultation["diagnosis_codes"]) == 1
        assert "created_date" in created_consultation
        
        # Step 4: Retrieve all consultations
        list_response = client.get("/api/consultation", headers=headers)
        assert list_response.status_code == 200
        consultations = list_response.json()
        
        # Step 5: Verify new consultation appears in list
        assert len(consultations) > 0
        found = False
        for consultation in consultations:
            if consultation["patient_name"] == "Jane Smith":
                found = True
                assert consultation["notes"] == consultation_data["notes"]
                assert len(consultation["diagnosis_codes"]) == 1
                break
        
        assert found, "Created consultation should appear in consultation list"
    
    def test_consultation_with_multiple_diagnosis_codes(self):
        """
        Test creating consultation with multiple diagnosis codes:
        1. Login
        2. Search for multiple diagnosis codes
        3. Create consultation with multiple codes
        4. Verify all codes are associated with consultation
        """
        # Step 1: Login
        login_response = client.post(
            "/api/login",
            json={"username": "testuser", "password": "testpass123"}
        )
        token = login_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Step 2: Get diagnosis codes
        search_response = client.get("/api/diagnosis?search=a", headers=headers)
        all_codes = search_response.json()
        assert len(all_codes) >= 2
        
        # Step 3: Create consultation with multiple codes
        consultation_data = {
            "patient_name": "Bob Johnson",
            "notes": "Patient has multiple conditions requiring treatment.",
            "diagnosis_code_ids": [all_codes[0]["id"], all_codes[1]["id"]]
        }
        
        create_response = client.post(
            "/api/consultation",
            headers=headers,
            json=consultation_data
        )
        assert create_response.status_code == 201
        created_consultation = create_response.json()
        
        # Step 4: Verify all codes are associated
        assert len(created_consultation["diagnosis_codes"]) == 2
        code_ids = [code["id"] for code in created_consultation["diagnosis_codes"]]
        assert all_codes[0]["id"] in code_ids
        assert all_codes[1]["id"] in code_ids
    
    def test_consultation_validation_error_flow(self):
        """
        Test validation error handling in consultation creation:
        1. Login
        2. Attempt to create consultation with invalid data
        3. Verify 422 validation error is returned
        4. Verify error details are provided
        """
        # Step 1: Login
        login_response = client.post(
            "/api/login",
            json={"username": "testuser", "password": "testpass123"}
        )
        token = login_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Step 2: Attempt to create consultation with empty patient name
        invalid_data = {
            "patient_name": "",  # Invalid: empty string
            "notes": "Some notes",
            "diagnosis_code_ids": [1]
        }
        
        create_response = client.post(
            "/api/consultation",
            headers=headers,
            json=invalid_data
        )
        
        # Step 3: Verify validation error
        assert create_response.status_code == 422
        error_detail = create_response.json()["detail"]
        assert isinstance(error_detail, list)
        assert len(error_detail) > 0
        
        # Verify error details include field information
        assert any("patient_name" in str(error) for error in error_detail)


class TestCompleteUserJourney:
    """
    Test complete user journey through the system.
    """
    
    def test_full_user_journey(self):
        """
        Test complete user journey:
        1. User logs in
        2. User views existing consultations (empty initially)
        3. User searches for diagnosis codes
        4. User creates new consultation
        5. User views updated consultation list
        6. User verifies new consultation appears
        
        This simulates the actual user workflow through the frontend.
        """
        # Step 1: User logs in
        login_response = client.post(
            "/api/login",
            json={"username": "testuser", "password": "testpass123"}
        )
        assert login_response.status_code == 200
        token = login_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Step 2: User views existing consultations (should be empty)
        initial_list_response = client.get("/api/consultation", headers=headers)
        assert initial_list_response.status_code == 200
        initial_consultations = initial_list_response.json()
        initial_count = len(initial_consultations)
        
        # Step 3: User searches for diagnosis codes
        search_response = client.get("/api/diagnosis?search=hypertension", headers=headers)
        assert search_response.status_code == 200
        diagnosis_codes = search_response.json()
        assert len(diagnosis_codes) > 0
        
        # Step 4: User creates new consultation
        new_consultation = {
            "patient_name": "Alice Williams",
            "notes": "Patient diagnosed with essential hypertension. Prescribed medication and lifestyle changes.",
            "diagnosis_code_ids": [diagnosis_codes[0]["id"]]
        }
        
        create_response = client.post(
            "/api/consultation",
            headers=headers,
            json=new_consultation
        )
        assert create_response.status_code == 201
        
        # Step 5: User views updated consultation list
        updated_list_response = client.get("/api/consultation", headers=headers)
        assert updated_list_response.status_code == 200
        updated_consultations = updated_list_response.json()
        
        # Step 6: Verify new consultation appears
        assert len(updated_consultations) == initial_count + 1
        
        # Find the new consultation
        new_consultation_found = False
        for consultation in updated_consultations:
            if consultation["patient_name"] == "Alice Williams":
                new_consultation_found = True
                assert "hypertension" in consultation["diagnosis_codes"][0]["description"].lower()
                assert "created_date" in consultation
                break
        
        assert new_consultation_found, "New consultation should appear in updated list"
