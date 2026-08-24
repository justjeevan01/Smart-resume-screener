import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, Text, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

def get_utc_now():
    return datetime.now(timezone.utc)

class ResumeModel(Base):
    __tablename__ = "resumes"
    
    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    candidate_name = Column(String(255), nullable=False, index=True)
    email = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    raw_text = Column(Text, nullable=False)
    file_name = Column(String(255), nullable=True)
    
    # Structured fields extracted (FR2)
    skills = Column(JSON, default=list)  # List[str]
    experience_years = Column(Float, default=0.0)
    education = Column(JSON, default=list)  # List[Dict[str, Any]]
    past_roles = Column(JSON, default=list)  # List[Dict[str, Any]]
    summary = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=get_utc_now)
    
    # Relationship
    match_results = relationship("MatchResultModel", back_populates="resume", cascade="all, delete-orphan")


class JobDescriptionModel(Base):
    __tablename__ = "job_descriptions"
    
    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    title = Column(String(255), nullable=False, index=True)
    department = Column(String(100), nullable=True)
    raw_text = Column(Text, nullable=False)
    required_skills = Column(JSON, default=list)  # List[str]
    min_experience = Column(Float, default=0.0)
    
    created_at = Column(DateTime, default=get_utc_now)
    
    # Relationship
    match_results = relationship("MatchResultModel", back_populates="job_description", cascade="all, delete-orphan")


class MatchResultModel(Base):
    __tablename__ = "match_results"
    
    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    resume_id = Column(String(36), ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True)
    jd_id = Column(String(36), ForeignKey("job_descriptions.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # LLM Fit Score & Reasoning (FR3, FR4)
    score = Column(Float, nullable=False, index=True)  # Scale 1.0 - 10.0
    justification = Column(Text, nullable=False)
    
    # Structured match metrics
    matched_skills = Column(JSON, default=list)  # List[str]
    missing_skills = Column(JSON, default=list)  # List[str]
    experience_fit = Column(String(50), nullable=True) # "exceeds", "meets", "under"
    strengths = Column(JSON, default=list)  # List[str]
    concerns = Column(JSON, default=list)  # List[str]
    
    # Provider metadata
    model_used = Column(String(100), default="gemini-2.5-flash")
    
    created_at = Column(DateTime, default=get_utc_now)
    
    # Relationships
    resume = relationship("ResumeModel", back_populates="match_results")
    job_description = relationship("JobDescriptionModel", back_populates="match_results")
