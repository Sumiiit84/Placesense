import io
import os
import re
from docx import Document
from pypdf import PdfReader


def _clean_text(raw: str) -> str:
    """Normalize line breaks and whitespace while keeping section structure intact."""
    raw = raw.replace("\r\n", "\n").replace("\r", "\n")
    lines = []
    for line in raw.split("\n"):
        cleaned = re.sub(r"[ \t]+", " ", line).strip()
        if cleaned:
            lines.append(cleaned)
    return "\n".join(lines)


def extract_text_from_pdf(file_bytes: bytes) -> str:
    reader = PdfReader(io.BytesIO(file_bytes))
    pages = []
    for page in reader.pages:
        page_text = page.extract_text() or ""
        if page_text.strip():
            pages.append(page_text)
    return _clean_text("\n".join(pages))


def extract_text_from_docx(file_bytes: bytes) -> str:
    doc = Document(io.BytesIO(file_bytes))
    chunks = []

    for para in doc.paragraphs:
        if para.text.strip():
            chunks.append(para.text)

    # Resumes often store skills/education in Word tables
    for table in doc.tables:
        for row in table.rows:
            row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_cells:
                chunks.append(" | ".join(dict.fromkeys(row_cells)))

    return _clean_text("\n".join(chunks))


def extract_text_from_bytes(file_bytes: bytes, filename: str) -> str:
    ext = os.path.splitext(filename or "")[1].lower()
    if ext == ".pdf":
        return extract_text_from_pdf(file_bytes)
    if ext == ".docx":
        return extract_text_from_docx(file_bytes)
    raise ValueError(f"Unsupported file type '{ext}'. Only PDF and DOCX are supported.")
