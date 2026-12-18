from schemas.resume_schema import ResumeAnalysisResponse
from services.resume_parser import parse_resume_text
from services.text_extractor import extract_text_from_bytes


def analyze_resume_bytes(file_bytes: bytes, filename: str) -> ResumeAnalysisResponse:
    """Extract text from a PDF/DOCX resume and parse structured skills & sections."""
    extracted_text = extract_text_from_bytes(file_bytes, filename)
    if not extracted_text.strip():
        raise ValueError("No readable text could be extracted from this resume.")

    parsed = parse_resume_text(extracted_text)
    return ResumeAnalysisResponse(**parsed)
