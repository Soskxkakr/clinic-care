"""
Property-based tests for diagnosis code search functionality.

Feature: clinic-care
"""
import pytest
from hypothesis import given, strategies as st, settings as hypothesis_settings
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.models import DiagnosisCode
from app.crud import search_diagnosis_codes
from app.database import Base


# Strategy for generating diagnosis codes (alphanumeric with dots, 3-10 chars)
diagnosis_code_strategy = st.text(
    alphabet=st.characters(whitelist_categories=("Lu", "Nd"), whitelist_characters="."),
    min_size=3,
    max_size=10
).filter(lambda x: x.strip() and any(c.isalnum() for c in x))

# Strategy for generating descriptions (any text, 5-200 chars)
description_strategy = st.text(
    alphabet=st.characters(min_codepoint=32, max_codepoint=126),
    min_size=5,
    max_size=200
).filter(lambda x: x.strip())

# Strategy for search terms (1-50 chars)
search_term_strategy = st.text(
    alphabet=st.characters(min_codepoint=32, max_codepoint=126),
    min_size=1,
    max_size=50
).filter(lambda x: x.strip())


@hypothesis_settings(
    max_examples=100,
    deadline=None
)
@given(
    codes_and_descriptions=st.lists(
        st.tuples(diagnosis_code_strategy, description_strategy),
        min_size=1,
        max_size=20,
        unique_by=lambda x: x[0]  # Ensure unique codes
    ),
    search_term=search_term_strategy
)
def test_property_6_search_returns_all_matching_codes_from_both_fields(
    codes_and_descriptions: list[tuple[str, str]],
    search_term: str
):
    """
    Feature: clinic-care, Property 6: Search returns all matching codes from both fields
    """
    # Create a fresh database session for each test run
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine)
    db_session = SessionLocal()
    
    try:
        # Insert diagnosis codes into the database
        inserted_codes = []
        for code, description in codes_and_descriptions:
            diagnosis_code = DiagnosisCode(
                code=code,
                description=description
            )
            db_session.add(diagnosis_code)
            inserted_codes.append((code, description))
        
        db_session.commit()
        
        # Perform the search
        results = search_diagnosis_codes(db_session, search_term)
        
        # Determine which codes should match (case-insensitive)
        search_lower = search_term.lower()
        expected_matches = [
            (code, desc) for code, desc in inserted_codes
            if search_lower in code.lower() or search_lower in desc.lower()
        ]
        
        # Verify that all expected matches are in results
        result_codes = [(r.code, r.description) for r in results]
        
        for expected_code, expected_desc in expected_matches:
            assert any(
                r_code == expected_code and r_desc == expected_desc
                for r_code, r_desc in result_codes
            ), f"Expected match not found: code='{expected_code}', desc='{expected_desc}'"
        
        # Verify that no unexpected results are returned
        for result_code, result_desc in result_codes:
            assert search_lower in result_code.lower() or search_lower in result_desc.lower(), \
                f"Unexpected result returned: code='{result_code}', desc='{result_desc}' does not match '{search_term}'"
        
        # Verify the count matches
        assert len(results) == len(expected_matches), \
            f"Expected {len(expected_matches)} results, got {len(results)}"
        
    finally:
        db_session.close()
