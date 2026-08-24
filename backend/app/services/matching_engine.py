import logging
from typing import Dict, Any, Optional, List
from backend.app.services.llm_provider import LLMProvider
from backend.app.schemas.pydantic_schemas import MatchOutput

logger = logging.getLogger(__name__)

class MatchingEngine:
    @classmethod
    async def compute_fit(
        cls,
        resume_data: Dict[str, Any],
        jd_data: Dict[str, Any],
        provider: Optional[str] = None,
        api_key: Optional[str] = None
    ) -> MatchOutput:
        """
        Screen a candidate resume against a JD using semantic reasoning (FR3, FR4).
        Returns validated MatchOutput schema.
        """
        try:
            result = await LLMProvider.match_resume_to_jd(
                resume_data=resume_data,
                jd_data=jd_data,
                provider=provider,
                api_key=api_key
            )
            
            # Normalize and bound score strictly between 1.0 and 10.0
            raw_score = float(result.get("score", 5.0))
            bounded_score = round(max(1.0, min(10.0, raw_score)), 1)
            
            return MatchOutput(
                score=bounded_score,
                justification=result.get("justification", "Evaluated candidate background against job requirements."),
                matched_skills=result.get("matched_skills", []),
                missing_skills=result.get("missing_skills", []),
                experience_fit=result.get("experience_fit", "meets"),
                strengths=result.get("strengths", []),
                concerns=result.get("concerns", []),
                model_used=result.get("model_used", "gemini-2.5-flash")
            )
        except Exception as e:
            logger.error(f"MatchingEngine evaluation failed: {e}", exc_info=True)
            # Fallback to Builtin Semantic Engine
            from backend.app.services.llm_provider import BuiltinSemanticEngine
            fallback_res = BuiltinSemanticEngine.evaluate_fit(resume_data, jd_data)
            return MatchOutput(
                score=fallback_res["score"],
                justification=fallback_res["justification"],
                matched_skills=fallback_res["matched_skills"],
                missing_skills=fallback_res["missing_skills"],
                experience_fit=fallback_res["experience_fit"],
                strengths=fallback_res["strengths"],
                concerns=fallback_res["concerns"],
                model_used=fallback_res["model_used"]
            )
