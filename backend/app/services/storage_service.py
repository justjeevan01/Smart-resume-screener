from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import desc
from backend.app.models.schema_models import ResumeModel, JobDescriptionModel, MatchResultModel
from backend.app.schemas.pydantic_schemas import ResumeExtractedData, JobDescriptionCreate, MatchOutput

class StorageService:
    @staticmethod
    def save_resume(
        db: Session, 
        raw_text: str, 
        extracted: Dict[str, Any], 
        file_name: Optional[str] = None
    ) -> ResumeModel:
        resume = ResumeModel(
            candidate_name=extracted.get("candidate_name", "Unknown Candidate"),
            email=extracted.get("email"),
            phone=extracted.get("phone"),
            raw_text=raw_text,
            file_name=file_name,
            skills=extracted.get("skills", []),
            experience_years=float(extracted.get("experience_years", 0.0) or 0.0),
            education=extracted.get("education", []),
            past_roles=extracted.get("past_roles", []),
            summary=extracted.get("summary")
        )
        db.add(resume)
        db.commit()
        db.refresh(resume)
        return resume

    @staticmethod
    def get_resume(db: Session, resume_id: str) -> Optional[ResumeModel]:
        return db.query(ResumeModel).filter(ResumeModel.id == resume_id).first()

    @staticmethod
    def list_resumes(db: Session, limit: int = 100) -> List[ResumeModel]:
        return db.query(ResumeModel).order_by(desc(ResumeModel.created_at)).limit(limit).all()

    @staticmethod
    def save_job_description(db: Session, jd_in: JobDescriptionCreate) -> JobDescriptionModel:
        jd = JobDescriptionModel(
            title=jd_in.title,
            department=jd_in.department,
            raw_text=jd_in.raw_text,
            required_skills=jd_in.required_skills or [],
            min_experience=jd_in.min_experience or 0.0
        )
        db.add(jd)
        db.commit()
        db.refresh(jd)
        return jd

    @staticmethod
    def get_job_description(db: Session, jd_id: str) -> Optional[JobDescriptionModel]:
        return db.query(JobDescriptionModel).filter(JobDescriptionModel.id == jd_id).first()

    @staticmethod
    def list_job_descriptions(db: Session, limit: int = 50) -> List[JobDescriptionModel]:
        return db.query(JobDescriptionModel).order_by(desc(JobDescriptionModel.created_at)).limit(limit).all()

    @staticmethod
    def save_match_result(
        db: Session, 
        resume_id: str, 
        jd_id: str, 
        match_output: MatchOutput
    ) -> MatchResultModel:
        # Check if already screened for this JD, update if exists or insert
        existing = db.query(MatchResultModel).filter(
            MatchResultModel.resume_id == resume_id,
            MatchResultModel.jd_id == jd_id
        ).first()

        if existing:
            existing.score = match_output.score
            existing.justification = match_output.justification
            existing.matched_skills = match_output.matched_skills
            existing.missing_skills = match_output.missing_skills
            existing.experience_fit = match_output.experience_fit
            existing.strengths = match_output.strengths
            existing.concerns = match_output.concerns
            existing.model_used = match_output.model_used
            db.commit()
            db.refresh(existing)
            return existing
        
        result = MatchResultModel(
            resume_id=resume_id,
            jd_id=jd_id,
            score=match_output.score,
            justification=match_output.justification,
            matched_skills=match_output.matched_skills,
            missing_skills=match_output.missing_skills,
            experience_fit=match_output.experience_fit,
            strengths=match_output.strengths,
            concerns=match_output.concerns,
            model_used=match_output.model_used
        )
        db.add(result)
        db.commit()
        db.refresh(result)
        return result

    @staticmethod
    def get_shortlist_for_jd(
        db: Session, 
        jd_id: str, 
        min_threshold: float = 7.0
    ) -> List[MatchResultModel]:
        """Rank candidates descending by score (FR6)."""
        return db.query(MatchResultModel).filter(
            MatchResultModel.jd_id == jd_id
        ).order_by(desc(MatchResultModel.score)).all()

    @staticmethod
    def clear_all(db: Session):
        """Helper to reset database if needed."""
        db.query(MatchResultModel).delete()
        db.query(ResumeModel).delete()
        db.query(JobDescriptionModel).delete()
        db.commit()
