from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime

# Education schema
class EducationItem(BaseModel):
    degree: Optional[str] = None
    institution: Optional[str] = None
    year: Optional[str] = None
    field_of_study: Optional[str] = None

# Past Role schema
class PastRoleItem(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    duration: Optional[str] = None
    description: Optional[str] = None

# Resume Schemas
class ResumeExtractedData(BaseModel):
    candidate_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    experience_years: float = 0.0
    education: List[EducationItem] = Field(default_factory=list)
    past_roles: List[PastRoleItem] = Field(default_factory=list)
    summary: Optional[str] = None

class ResumeResponse(ResumeExtractedData):
    id: str
    file_name: Optional[str] = None
    raw_text: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

# Job Description Schemas
class JobDescriptionCreate(BaseModel):
    title: str
    department: Optional[str] = "Engineering"
    raw_text: str
    required_skills: Optional[List[str]] = Field(default_factory=list)
    min_experience: Optional[float] = 0.0

class JobDescriptionResponse(BaseModel):
    id: str
    title: str
    department: Optional[str]
    raw_text: str
    required_skills: List[str]
    min_experience: float
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

# Match / LLM Screening Schemas
class MatchOutput(BaseModel):
    score: float = Field(ge=1.0, le=10.0, description="Fit score from 1.0 to 10.0")
    justification: str = Field(description="Detailed explanation of the rating")
    matched_skills: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    experience_fit: Optional[str] = "meets" # "exceeds", "meets", "under"
    strengths: List[str] = Field(default_factory=list)
    concerns: List[str] = Field(default_factory=list)
    model_used: Optional[str] = "gemini-2.5-flash"

class ScreeningRequest(BaseModel):
    jd_id: str
    resume_ids: Optional[List[str]] = None # If None, screen all resumes
    llm_provider: Optional[str] = None # "gemini", "openai", "groq", "builtin"
    api_key: Optional[str] = None

class CandidateMatchDetail(BaseModel):
    match_id: str
    resume_id: str
    candidate_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    score: float
    justification: str
    matched_skills: List[str]
    missing_skills: List[str]
    candidate_skills: List[str]
    experience_years: float
    min_experience_required: float
    experience_fit: Optional[str]
    education: List[EducationItem]
    past_roles: List[PastRoleItem]
    strengths: List[str]
    concerns: List[str]
    created_at: datetime
    is_shortlisted: bool

class ShortlistResponse(BaseModel):
    jd: JobDescriptionResponse
    threshold: float
    total_screened: int
    shortlisted_count: int
    candidates: List[CandidateMatchDetail]

# LLM Config validation
class LLMConfigTestRequest(BaseModel):
    provider: str
    api_key: str

class LLMConfigTestResponse(BaseModel):
    success: bool
    message: str
    model_name: Optional[str] = None
