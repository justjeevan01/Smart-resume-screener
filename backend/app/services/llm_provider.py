import json
import os
import re
import logging
from typing import Dict, Any, Optional, Tuple, List
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

# Common Tech Skill Aliases & Taxonomy
SKILL_ALIASES = {
    "js": "javascript", "ts": "typescript", "py": "python", "react": "react.js",
    "reactjs": "react.js", "next": "next.js", "nextjs": "next.js", "node": "node.js",
    "nodejs": "node.js", "postgres": "postgresql", "mongo": "mongodb", "k8s": "kubernetes",
    "aws": "amazon web services", "gcp": "google cloud platform", "docker": "docker",
    "fastapi": "fastapi", "flask": "flask", "django": "django", "graphql": "graphql",
    "rest": "rest api", "tailwind": "tailwindcss", "ci/cd": "cicd", "ml": "machine learning",
    "ai": "artificial intelligence", "nlp": "natural language processing", "llm": "large language models",
    "sql": "sql", "nosql": "nosql", "redis": "redis", "kafka": "apache kafka",
    "spark": "apache spark", "pytorch": "pytorch", "tensorflow": "tensorflow",
    "vue": "vue.js", "angular": "angular", "c++": "c++", "c#": "c#", "golang": "go"
}

def normalize_skill(skill: str) -> str:
    cleaned = skill.lower().strip()
    return SKILL_ALIASES.get(cleaned, cleaned)


class BuiltinSemanticEngine:
    """
    High-Fidelity Deterministic Semantic NLP Engine.
    Used for instant evaluation, offline testing, CI/CD validation,
    or as a fallback when no external API key is provided.
    """
    @classmethod
    def evaluate_fit(cls, resume_data: Dict[str, Any], jd_data: Dict[str, Any]) -> Dict[str, Any]:
        candidate_skills = [normalize_skill(s) for s in resume_data.get("skills", [])]
        jd_skills = [normalize_skill(s) for s in jd_data.get("required_skills", [])]
        
        # If JD didn't supply required_skills explicitly, extract potential skills from JD raw text
        if not jd_skills and jd_data.get("raw_text"):
            text_lower = jd_data["raw_text"].lower()
            detected = []
            for alias, canonical in SKILL_ALIASES.items():
                pattern = r'\b' + re.escape(alias) + r'\b'
                if re.search(pattern, text_lower):
                    detected.append(canonical)
            jd_skills = list(set(detected))

        # Skill matching
        matched_set = set()
        missing_set = set()
        
        for req in jd_skills:
            req_norm = normalize_skill(req)
            if any(req_norm in c_skill or c_skill in req_norm for c_skill in candidate_skills):
                matched_set.add(req)
            else:
                missing_set.add(req)

        # Experience calculation
        cand_exp = float(resume_data.get("experience_years", 0.0) or 0.0)
        req_exp = float(jd_data.get("min_experience", 0.0) or 0.0)
        
        if req_exp > 0:
            exp_ratio = min(cand_exp / req_exp, 1.4)
            if cand_exp >= req_exp * 1.2:
                exp_fit = "exceeds"
            elif cand_exp >= req_exp * 0.85:
                exp_fit = "meets"
            else:
                exp_fit = "under"
        else:
            exp_ratio = 1.0
            exp_fit = "meets"

        # Skills score (0 to 6.5)
        skill_coverage = len(matched_set) / max(len(jd_skills), 1) if jd_skills else 0.85
        skill_score = skill_coverage * 6.5
        
        # Experience score (0 to 2.5)
        exp_score = min(exp_ratio, 1.2) * 2.1
        
        # Education & Breadth bonus (0 to 1.0)
        education_list = resume_data.get("education", [])
        has_relevant_edu = any(
            any(k in str(edu).lower() for k in ["computer", "software", "engineering", "b.tech", "b.s.", "m.s.", "phd", "science", "information"])
            for edu in education_list
        )
        edu_score = 1.0 if has_relevant_edu else 0.6
        
        # Total Raw Score (1.0 to 10.0)
        raw_score = skill_score + exp_score + edu_score
        final_score = round(max(1.0, min(10.0, raw_score)), 1)

        # Formulate Strengths & Concerns
        strengths = []
        concerns = []
        
        if matched_set:
            top_matched = list(matched_set)[:4]
            strengths.append(f"Demonstrates strong capability in core competencies: {', '.join(top_matched)}.")
        if exp_fit == "exceeds":
            strengths.append(f"Exceeds target experience requirement with {cand_exp} years vs {req_exp} years required.")
        elif exp_fit == "meets":
            strengths.append(f"Solid experience background ({cand_exp} years) matching the target seniority level.")
            
        if missing_set:
            missing_top = list(missing_set)[:3]
            concerns.append(f"Skill gaps identified in: {', '.join(missing_top)}.")
        if exp_fit == "under":
            concerns.append(f"Years of experience ({cand_exp} yrs) falls short of the required threshold ({req_exp} yrs).")

        # Justification narrative
        candidate_name = resume_data.get("candidate_name", "The candidate")
        if final_score >= 8.5:
            verdict = "exceptional alignment"
            summary = f"{candidate_name} exhibits an {verdict} with the job requirements. Possesses key competencies in {', '.join(list(matched_set)[:3]) or 'required domains'} with a proven track record ({cand_exp} yrs) and relevant education."
        elif final_score >= 7.0:
            verdict = "strong fit"
            summary = f"{candidate_name} is a {verdict} for this role with {cand_exp} years of industry experience. Covers essential requirements ({len(matched_set)}/{max(len(jd_skills),1)} core skills matched), making them a solid shortlist candidate."
        elif final_score >= 5.0:
            verdict = "moderate/partial fit"
            summary = f"{candidate_name} demonstrates {verdict}. While they bring relevant skills ({', '.join(list(matched_set)[:2]) or 'foundations'}), key gaps in {', '.join(list(missing_set)[:2]) or 'specialized domains'} may require onboarding ramp-up."
        else:
            verdict = "low alignment"
            summary = f"{candidate_name} shows {verdict} for this specific position. Significant skill disparities and experience mismatch indicate they do not meet the core criteria at this stage."

        return {
            "score": final_score,
            "justification": summary,
            "matched_skills": sorted(list(matched_set)),
            "missing_skills": sorted(list(missing_set)),
            "experience_fit": exp_fit,
            "strengths": strengths,
            "concerns": concerns,
            "model_used": "Builtin-Semantic-Matcher-v1"
        }


class LLMProvider:
    """Unified LLM Provider supporting Google Gemini, OpenAI, Groq, and Fallback."""
    
    @staticmethod
    def _clean_json_response(raw_text: str) -> str:
        """Extract clean JSON from code blocks or raw text."""
        raw_text = raw_text.strip()
        # Strip markdown ```json ... ```
        match = re.search(r'```(?:json)?\s*([\s\S]*?)\s*```', raw_text)
        if match:
            return match.group(1).strip()
        return raw_text

    @classmethod
    async def extract_resume_entities(
        cls, 
        raw_text: str, 
        provider: Optional[str] = None, 
        api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        """Extract structured resume JSON fields using LLM or rule-based fallback."""
        active_provider = provider or settings.DEFAULT_LLM_PROVIDER
        key = api_key or getattr(settings, f"{active_provider.upper()}_API_KEY", None)

        prompt = f"""You are an expert ATS recruitment parser. Extract structured candidate information from the resume below.
Return ONLY valid JSON matching this schema:
{{
  "candidate_name": "Full Name",
  "email": "email@example.com or null",
  "phone": "phone number or null",
  "skills": ["Skill1", "Skill2", "Skill3"],
  "experience_years": 4.5,
  "education": [
    {{"degree": "B.S. Computer Science", "institution": "University Name", "year": "2020", "field_of_study": "Computer Science"}}
  ],
  "past_roles": [
    {{"title": "Software Engineer", "company": "Acme Corp", "duration": "2021-2023", "description": "Key contributions"}}
  ],
  "summary": "Brief 2 sentence candidate bio"
}}

Resume Content:
\"\"\"{raw_text[:4000]}\"\"\"
"""
        # Try Gemini API if key is present
        if (active_provider == "gemini" or not active_provider) and (key or os.environ.get("GEMINI_API_KEY")):
            actual_key = key or os.environ.get("GEMINI_API_KEY")
            try:
                from google import genai
                client = genai.Client(api_key=actual_key)
                response = client.models.generate_content(
                    model='gemini-3.6-flash',
                    contents=prompt,
                )
                cleaned = cls._clean_json_response(response.text)
                return json.loads(cleaned)
            except Exception as e:
                logger.warning(f"Gemini entity extraction failed, using heuristic extractor: {e}")

        # Try OpenAI if key is present
        if active_provider == "openai" and (key or os.environ.get("OPENAI_API_KEY")):
            actual_key = key or os.environ.get("OPENAI_API_KEY")
            try:
                from openai import OpenAI
                client = OpenAI(api_key=actual_key)
                resp = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[{"role": "user", "content": prompt}],
                    response_format={"type": "json_object"}
                )
                return json.loads(resp.choices[0].message.content)
            except Exception as e:
                logger.warning(f"OpenAI entity extraction failed: {e}")

        # Rule-based fallback extractor
        return cls._heuristic_extract(raw_text)

    @classmethod
    async def match_resume_to_jd(
        cls,
        resume_data: Dict[str, Any],
        jd_data: Dict[str, Any],
        provider: Optional[str] = None,
        api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        """Perform semantic match scoring and justification."""
        active_provider = provider or settings.DEFAULT_LLM_PROVIDER
        key = api_key or getattr(settings, f"{active_provider.upper()}_API_KEY", None)

        prompt = f"""You are a Lead Technical Hiring Evaluator and Talent Partner.
Evaluate the following candidate's resume against the Job Description.

Candidate Profile (JSON):
{json.dumps(resume_data, indent=2)}

Job Description:
Title: {jd_data.get('title')}
Target Experience: {jd_data.get('min_experience', 0)} years
Required Skills: {json.dumps(jd_data.get('required_skills', []))}
Description:
{jd_data.get('raw_text')}

Instructions:
1. Provide a numeric Fit Score from 1.0 to 10.0:
   - 9.0–10.0: Exceptional match (exceeds skills, perfect experience, leadership)
   - 7.0–8.9: Strong shortlist candidate (meets core skills, adequate seniority)
   - 5.0–6.9: Moderate fit (some transferable skills, missing key proficiencies)
   - 1.0–4.9: Weak / Poor fit (significant disconnect in tech stack or seniority)
2. Provide a 2-3 sentence executive recruiter justification explaining WHY this score was assigned.
3. List matched skills and missing skills.
4. List 2 key strengths and 1-2 potential concerns/growth areas.

Return ONLY valid JSON matching this schema:
{{
  "score": 8.5,
  "justification": "Clear and detailed justification...",
  "matched_skills": ["Skill1", "Skill2"],
  "missing_skills": ["Skill3"],
  "experience_fit": "meets", 
  "strengths": ["Strength 1", "Strength 2"],
  "concerns": ["Concern 1"],
  "model_used": "model-name"
}}
"""
        # Try Gemini API if key is present
        if (active_provider == "gemini" or not active_provider) and (key or os.environ.get("GEMINI_API_KEY")):
            actual_key = key or os.environ.get("GEMINI_API_KEY")
            try:
                from google import genai
                client = genai.Client(api_key=actual_key)
                response = client.models.generate_content(
                    model='gemini-2.5-flash',
                    contents=prompt,
                )
                cleaned = cls._clean_json_response(response.text)
                res = json.loads(cleaned)
                res["model_used"] = "gemini-3.6-flash"
                res["score"] = float(res.get("score", 7.0))
                return res
            except Exception as e:
                logger.warning(f"Gemini scoring failed: {e}, falling back to Builtin Semantic Matcher")

        # Try OpenAI API if requested
        if active_provider == "openai" and (key or os.environ.get("OPENAI_API_KEY")):
            actual_key = key or os.environ.get("OPENAI_API_KEY")
            try:
                from openai import OpenAI
                client = OpenAI(api_key=actual_key)
                resp = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[{"role": "user", "content": prompt}],
                    response_format={"type": "json_object"}
                )
                res = json.loads(resp.choices[0].message.content)
                res["model_used"] = "gpt-4o-mini"
                res["score"] = float(res.get("score", 7.0))
                return res
            except Exception as e:
                logger.warning(f"OpenAI scoring failed: {e}")

        # High-Fidelity Builtin Semantic Matcher
        return BuiltinSemanticEngine.evaluate_fit(resume_data, jd_data)

    @classmethod
    def _heuristic_extract(cls, text: str) -> Dict[str, Any]:
        """Fast rule-based entity extraction for name, emails, phone, skills, and experience."""
        # Email
        email_match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
        email = email_match.group(0) if email_match else None
        
        # Phone
        phone_match = re.search(r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)
        phone = phone_match.group(0) if phone_match else None
        
        # Candidate Name: top non-empty line before email
        lines = [line.strip() for line in text.splitlines() if line.strip()]
        name = "Candidate"
        for line in lines[:5]:
            if "@" not in line and not re.search(r'\d{3}', line) and len(line.split()) in [2, 3, 4] and not any(w in line.lower() for w in ["resume", "curriculum", "page", "contact"]):
                name = line.strip().title()
                break

        # Skills detected from taxonomy
        skills_found = set()
        text_lower = text.lower()
        for alias, canonical in SKILL_ALIASES.items():
            pattern = r'\b' + re.escape(alias) + r'\b'
            if re.search(pattern, text_lower):
                # Map to nice display form
                skills_found.add(canonical.title() if len(canonical) > 3 else canonical.upper())

        # Experience extraction heuristic (looking for 'X years' or date ranges)
        exp_years = 0.0
        exp_match = re.search(r'(\d+(?:\.\d+)?)\+?\s*(?:years|yrs)\b', text_lower)
        if exp_match:
            try:
                exp_years = float(exp_match.group(1))
            except ValueError:
                exp_years = 3.0
        else:
            # Count distinct year ranges (e.g. 2018 - 2023)
            years = [int(y) for y in re.findall(r'\b(20\d{2}|19\d{2})\b', text)]
            if len(years) >= 2:
                exp_years = max(1.0, float(max(years) - min(years)))
            else:
                exp_years = 3.5

        # Education degree heuristic
        education = []
        for line in lines:
            line_l = line.lower()
            if any(deg in line_l for deg in ["bachelor", "master", "phd", "b.s", "m.s", "b.tech", "m.tech", "degree", "university", "college", "institute"]):
                education.append({
                    "degree": line,
                    "institution": "University / Institute",
                    "year": re.search(r'\b(20\d{2}|19\d{2})\b', line).group(0) if re.search(r'\b(20\d{2}|19\d{2})\b', line) else None,
                    "field_of_study": "Engineering / Science"
                })
                if len(education) >= 2:
                    break

        return {
            "candidate_name": name,
            "email": email,
            "phone": phone,
            "skills": sorted(list(skills_found)),
            "experience_years": exp_years,
            "education": education,
            "past_roles": [],
            "summary": f"Professional with {exp_years} years of experience in {', '.join(list(skills_found)[:3]) if skills_found else 'software engineering'}."
        }
