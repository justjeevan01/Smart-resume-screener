import logging
from typing import Dict, Any, Optional
from backend.app.services.llm_provider import LLMProvider
from backend.app.schemas.pydantic_schemas import ResumeExtractedData

logger = logging.getLogger(__name__)

class ResumeExtractionService:
    @classmethod
    async def extract_structured_data(
        cls, 
        raw_text: str, 
        provider: Optional[str] = None, 
        api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Extract structured candidate data (name, skills, experience_years, education, past_roles).
        Satisfies FR2.
        """
        if not raw_text or not raw_text.strip():
            return {
                "candidate_name": "Unknown Candidate",
                "email": None,
                "phone": None,
                "skills": [],
                "experience_years": 0.0,
                "education": [],
                "past_roles": [],
                "summary": ""
            }
        
        try:
            extracted = await LLMProvider.extract_resume_entities(
                raw_text=raw_text, 
                provider=provider, 
                api_key=api_key
            )
            # Ensure required keys
            extracted.setdefault("candidate_name", "Candidate")
            extracted.setdefault("skills", [])
            extracted.setdefault("experience_years", 0.0)
            extracted.setdefault("education", [])
            extracted.setdefault("past_roles", [])
            return extracted
        except Exception as e:
            logger.error(f"Error extracting resume structured data: {e}")
            return LLMProvider._heuristic_extract(raw_text)
