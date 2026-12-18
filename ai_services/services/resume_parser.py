import json
import os
import re
from pathlib import Path
from typing import Dict, List, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

CONFIG_PATH = Path(__file__).resolve().parent.parent / "config" / "skills_dictionary.json"

with open(CONFIG_PATH, "r", encoding="utf-8") as f:
    SKILLS_CATALOG: Dict[str, Dict[str, List[str]]] = json.load(f)


SECTION_HEADERS = {
    "skills": [
        "skills",
        "technical skills",
        "core competencies",
        "technologies",
        "tech stack",
        "tools & technologies",
        "skills & tools",
    ],
    "education": [
        "education",
        "academic background",
        "academic qualifications",
        "qualifications",
        "academic details",
    ],
    "projects": [
        "projects",
        "academic projects",
        "personal projects",
        "key projects",
        "major projects",
    ],
    "experience": [
        "experience",
        "work experience",
        "internship",
        "internships",
        "professional experience",
        "employment history",
    ],
    "certifications": [
        "certifications",
        "certificates",
        "achievements",
        "awards",
        "courses",
    ],
}

IGNORED_HEADERS = {
    "summary",
    "profile",
    "objective",
    "career objective",
    "about me",
    "declaration",
    "references",
    "languages",
    "hobbies",
    "interests",
    "personal details",
}


def _normalize_heading(line: str) -> str:
    return re.sub(r"[:\-|•\s]+$", "", line.strip()).lower()


def split_sections(text: str) -> Dict[str, List[str]]:
    sections: Dict[str, List[str]] = {
        "skills": [],
        "education": [],
        "projects": [],
        "experience": [],
        "certifications": [],
        "other": [],
    }

    current_section = "other"

    for raw_line in text.split("\n"):
        line = raw_line.strip()
        if not line:
            continue

        normalized = _normalize_heading(line)
        matched_section = None

        if len(normalized) <= 45:
            for section_name, keywords in SECTION_HEADERS.items():
                if normalized in keywords:
                    matched_section = section_name
                    break

            if matched_section is None and normalized in IGNORED_HEADERS:
                matched_section = "other"

        if matched_section is not None:
            current_section = matched_section
            continue

        sections[current_section].append(line)

    return sections


def _build_alias_pattern(alias: str) -> re.Pattern:
    escaped = re.escape(alias.lower())
    return re.compile(rf"(?<![a-z0-9_+#.]){escaped}(?![a-z0-9_+#.])", re.IGNORECASE)


def _tfidf_phrase_matches(text: str, candidate_phrases: List[str], threshold: float = 0.25) -> set:
    """Use Scikit-learn TF-IDF cosine similarity on multi-word skill phrases."""
    if not text.strip() or not candidate_phrases:
        return set()

    try:
        vectorizer = TfidfVectorizer(ngram_range=(1, 3), stop_words="english")
        corpus = [text.lower()] + [p.lower() for p in candidate_phrases]
        matrix = vectorizer.fit_transform(corpus)
        sims = cosine_similarity(matrix[0:1], matrix[1:]).flatten()
        return {
            candidate_phrases[idx]
            for idx, score in enumerate(sims)
            if score >= threshold
        }
    except ValueError:
        return set()


def extract_skills(full_text: str, skills_section_lines: List[str]) -> Tuple[List[str], Dict[str, List[str]]]:
    lowered_full = full_text.lower()
    lowered_skills_section = "\n".join(skills_section_lines).lower()

    multi_word_aliases = []
    alias_to_canonical: Dict[str, Tuple[str, str]] = {}

    for category, skill_map in SKILLS_CATALOG.items():
        for canonical, aliases in skill_map.items():
            for alias in aliases:
                alias_to_canonical[alias.lower()] = (category, canonical)
                if " " in alias:
                    multi_word_aliases.append(alias.lower())

    tfidf_hits = _tfidf_phrase_matches(lowered_full, multi_word_aliases, threshold=0.22)

    found_by_category: Dict[str, List[str]] = {}
    seen_skills = set()

    for category, skill_map in SKILLS_CATALOG.items():
        for canonical, aliases in skill_map.items():
            matched = False

            for alias in aliases:
                alias_lower = alias.lower()
                if _build_alias_pattern(alias_lower).search(lowered_full):
                    matched = True
                    break
                if alias_lower in tfidf_hits and alias_lower in lowered_full:
                    matched = True
                    break

            # Special standalone check for "C" only inside the Skills section
            if not matched and canonical == "C" and lowered_skills_section:
                if re.search(r"(?<![a-z0-9_+#.])c(?![a-z0-9_+#.])", lowered_skills_section):
                    matched = True

            if matched and canonical not in seen_skills:
                seen_skills.add(canonical)
                found_by_category.setdefault(category, []).append(canonical)

    ordered_skills = []
    for category in SKILLS_CATALOG:
        ordered_skills.extend(found_by_category.get(category, []))

    return ordered_skills, found_by_category


def _clean_entry(line: str) -> str:
    return re.sub(r"^[•\-*▪◦]+\s*", "", line).strip()


def _extract_entries(lines: List[str], limit: int = 8) -> List[str]:
    entries: List[str] = []
    seen = set()

    for line in lines:
        cleaned = _clean_entry(line)
        if len(cleaned) < 4:
            continue
        key = cleaned.lower()
        if key not in seen:
            seen.add(key)
            entries.append(cleaned)
        if len(entries) >= limit:
            break

    return entries


def _extract_education_fallback(full_text: str) -> List[str]:
    degree_pattern = re.compile(
        r"\b(mca|bca|b\.?tech|m\.?tech|b\.?e|m\.?e|b\.?sc|m\.?sc|bachelor|master|diploma|10th|12th|hsc|ssc)\b",
        re.IGNORECASE,
    )
    results = []
    seen = set()
    for line in full_text.split("\n"):
        cleaned = _clean_entry(line)
        if degree_pattern.search(cleaned) and len(cleaned) >= 5:
            key = cleaned.lower()
            if key not in seen:
                seen.add(key)
                results.append(cleaned)
        if len(results) >= 6:
            break
    return results


def parse_resume_text(text: str) -> dict:
    sections = split_sections(text)
    skills, skill_categories = extract_skills(text, sections["skills"])

    education = _extract_entries(sections["education"], limit=6)
    if not education:
        education = _extract_education_fallback(text)

    projects = _extract_entries(sections["projects"], limit=8)
    experience = _extract_entries(sections["experience"], limit=8)
    certifications = _extract_entries(sections["certifications"], limit=6)

    return {
        "extracted_text": text,
        "skills": skills,
        "skill_categories": skill_categories,
        "education": education,
        "projects": projects,
        "experience": experience,
        "certifications": certifications,
        "skill_count": len(skills),
    }
