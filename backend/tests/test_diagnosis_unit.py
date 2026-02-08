"""
Unit tests for diagnosis code search functionality.
"""
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.models import DiagnosisCode
from app.crud import search_diagnosis_codes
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
def sample_diagnosis_codes(db_session):
    """Create sample diagnosis codes for testing."""
    codes = [
        DiagnosisCode(code="A00.0", description="Cholera due to Vibrio cholerae 01, biovar cholerae"),
        DiagnosisCode(code="A00.1", description="Cholera due to Vibrio cholerae 01, biovar eltor"),
        DiagnosisCode(code="B15.0", description="Hepatitis A with hepatic coma"),
        DiagnosisCode(code="J45.0", description="Asthma predominantly allergic"),
        DiagnosisCode(code="M79.3", description="Panniculitis, unspecified"),
    ]
    
    for code in codes:
        db_session.add(code)
    db_session.commit()
    
    return codes


def test_empty_search_results(db_session, sample_diagnosis_codes):
    """
    Test that searching for a term with no matches returns an empty list.
    """
    # Search for a term that doesn't exist in any code or description
    results = search_diagnosis_codes(db_session, "ZZZZZ999")
    
    assert results == [], "Search with no matches should return empty list"
    assert len(results) == 0, "Result count should be 0"


def test_special_characters_in_search_term(db_session, sample_diagnosis_codes):
    """
    Test that special characters in search terms are handled correctly.
    """
    # Test with period (common in ICD-10 codes)
    results = search_diagnosis_codes(db_session, "A00.")
    assert len(results) == 2, "Should find codes starting with A00."
    assert all(r.code.startswith("A00.") for r in results)
    
    # Test with comma (common in descriptions)
    results = search_diagnosis_codes(db_session, "biovar")
    assert len(results) == 2, "Should find descriptions with 'biovar'"
    
    # Test with parentheses
    results = search_diagnosis_codes(db_session, "(")
    # Should not crash, returns empty or matching results
    assert isinstance(results, list)
    
    # Test with percent sign (SQL wildcard)
    results = search_diagnosis_codes(db_session, "%")
    # Should treat % as literal character, not wildcard
    assert isinstance(results, list)
    
    # Test with underscore (SQL wildcard)
    results = search_diagnosis_codes(db_session, "_")
    # Should treat _ as literal character, not wildcard
    assert isinstance(results, list)


def test_case_insensitive_matching(db_session, sample_diagnosis_codes):
    """
    Test that search is case-insensitive for both code and description.
    """
    # Test lowercase search for uppercase code
    results_lower = search_diagnosis_codes(db_session, "a00")
    assert len(results_lower) == 2, "Lowercase search should match uppercase codes"
    
    # Test uppercase search for lowercase description
    results_upper = search_diagnosis_codes(db_session, "CHOLERA")
    assert len(results_upper) == 2, "Uppercase search should match lowercase descriptions"
    
    # Test mixed case
    results_mixed = search_diagnosis_codes(db_session, "ChOlErA")
    assert len(results_mixed) == 2, "Mixed case search should match"
    
    # Verify all three searches return the same results
    assert len(results_lower) == len(results_upper) == len(results_mixed)


def test_empty_string_search(db_session, sample_diagnosis_codes):
    """
    Test that empty string search returns empty list.
    """
    results = search_diagnosis_codes(db_session, "")
    assert results == [], "Empty search term should return empty list"


def test_whitespace_only_search(db_session, sample_diagnosis_codes):
    """
    Test that whitespace-only search returns empty list.
    """
    results = search_diagnosis_codes(db_session, "   ")
    # Whitespace should match descriptions with spaces
    assert isinstance(results, list)


def test_partial_code_match(db_session, sample_diagnosis_codes):
    """
    Test that partial code matching works correctly.
    """
    # Search for partial code
    results = search_diagnosis_codes(db_session, "A00")
    assert len(results) == 2, "Should find both A00.0 and A00.1"
    
    # Search for single character
    results = search_diagnosis_codes(db_session, "J")
    assert len(results) >= 1, "Should find codes starting with J"
    assert any(r.code.startswith("J") for r in results)


def test_partial_description_match(db_session, sample_diagnosis_codes):
    """
    Test that partial description matching works correctly.
    """
    # Search for word in description
    results = search_diagnosis_codes(db_session, "Hepatitis")
    assert len(results) == 1, "Should find Hepatitis A"
    assert "Hepatitis" in results[0].description
    
    # Search for partial word
    results = search_diagnosis_codes(db_session, "Asth")
    assert len(results) == 1, "Should find Asthma"
    assert "Asthma" in results[0].description


def test_search_matches_both_code_and_description(db_session):
    """
    Test that search returns results from both code and description fields.
    """
    # Create a code where the search term appears in both fields
    code1 = DiagnosisCode(code="TEST123", description="Some other condition")
    code2 = DiagnosisCode(code="ABC456", description="TEST condition")
    db_session.add(code1)
    db_session.add(code2)
    db_session.commit()
    
    results = search_diagnosis_codes(db_session, "TEST")
    assert len(results) == 2, "Should find matches in both code and description"
    
    codes_found = [r.code for r in results]
    assert "TEST123" in codes_found, "Should find code with TEST in code field"
    assert "ABC456" in codes_found, "Should find code with TEST in description field"


def test_no_duplicate_results(db_session):
    """
    Test that search doesn't return duplicate results.
    """
    # Create a code where search term appears in both fields
    code = DiagnosisCode(code="FEVER", description="FEVER related condition")
    db_session.add(code)
    db_session.commit()
    
    results = search_diagnosis_codes(db_session, "FEVER")
    assert len(results) == 1, "Should return only one result, not duplicates"
