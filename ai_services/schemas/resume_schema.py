from typing import Dict, List
from pydantic import BaseModel, Field


class ResumeAnalysisResponse(BaseModel):
    extracted_text: str = ""
    skills: List[str] = Field(default_factory=list)
    skill_categories: Dict[str, List[str]] = Field(default_factory=dict)
    education: List[str] = Field(default_factory=list)
    projects: List[str] = Field(default_factory=list)
    experience: List[str] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    skill_count: int = 0
