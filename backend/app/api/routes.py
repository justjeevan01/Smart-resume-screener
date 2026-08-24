import os
import shutil
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.config import settings
from backend.app.models.schema_models import ResumeModel, JobDescriptionModel, MatchResultModel
from backend.app.schemas.pydantic_schemas import (
    ResumeResponse,
    JobDescriptionCreate,
    JobDescriptionResponse,
    ScreeningRequest,
    MatchOutput,
    CandidateMatchDetail,
    ShortlistResponse,
    LLMConfigTestRequest,
    LLMConfigTestResponse,
    EducationItem,
    PastRoleItem
)
from backend.app.services.parser_service import ResumeParserService
from backend.app.services.extraction_service import ResumeExtractionService
from backend.app.services.matching_engine import MatchingEngine
from backend.app.services.storage_service import StorageService

router = APIRouter()

# ----------------- RESUME ENDPOINTS -----------------

@router.post("/resumes/upload", response_model=List[ResumeResponse])
async def upload_resumes(
    files: List[UploadFile] = File(...),
    llm_provider: Optional[str] = Form(None),
    api_key: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    """
    Upload and parse one or more resumes (PDF, TXT, DOCX/MD) [FR1, FR2].
    Extracts text and structured entities.
    """
    results = []
    for file in files:
        contents = await file.read()
        file_name = file.filename or "uploaded_resume"
        
        # 1. Parse raw text
        raw_text = ResumeParserService.parse_file(file_name, contents)
        if not raw_text or len(raw_text.strip()) < 10:
            raw_text = f"Candidate Resume - {file_name}\nExtracted text was minimal or image-based."

        # 2. Extract structured fields (FR2)
        extracted = await ResumeExtractionService.extract_structured_data(
            raw_text=raw_text,
            provider=llm_provider,
            api_key=api_key
        )
        
        # 3. Store in DB
        resume_record = StorageService.save_resume(
            db=db,
            raw_text=raw_text,
            extracted=extracted,
            file_name=file_name
        )
        results.append(resume_record)
        
    return results


@router.get("/resumes", response_model=List[ResumeResponse])
def get_all_resumes(db: Session = Depends(get_db)):
    """Retrieve all parsed resumes in the system."""
    return StorageService.list_resumes(db)


@router.get("/resumes/{resume_id}", response_model=ResumeResponse)
def get_resume(resume_id: str, db: Session = Depends(get_db)):
    resume = StorageService.get_resume(db, resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return resume


@router.delete("/resumes/{resume_id}")
def delete_resume(resume_id: str, db: Session = Depends(get_db)):
    resume = StorageService.get_resume(db, resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    db.delete(resume)
    db.commit()
    return {"status": "success", "message": "Resume deleted"}


@router.delete("/resumes")
def clear_all_resumes(db: Session = Depends(get_db)):
    db.query(MatchResultModel).delete()
    db.query(ResumeModel).delete()
    db.commit()
    return {"status": "success", "message": "All resumes and matches cleared"}


# ----------------- JOB DESCRIPTION ENDPOINTS -----------------

@router.post("/jobs", response_model=JobDescriptionResponse)
def create_job_description(
    jd_in: JobDescriptionCreate,
    db: Session = Depends(get_db)
):
    """Create a new Job Description record."""
    if not jd_in.raw_text.strip():
        raise HTTPException(status_code=400, detail="Job description text cannot be empty.")
    
    # Auto-extract skills if not provided
    if not jd_in.required_skills:
        from backend.app.services.llm_provider import SKILL_ALIASES
        import re
        detected = []
        text_lower = jd_in.raw_text.lower()
        for alias, canonical in SKILL_ALIASES.items():
            pattern = r'\b' + re.escape(alias) + r'\b'
            if re.search(pattern, text_lower):
                detected.append(canonical.title() if len(canonical) > 3 else canonical.upper())
        jd_in.required_skills = sorted(list(set(detected)))
        
    return StorageService.save_job_description(db, jd_in)


@router.get("/jobs", response_model=List[JobDescriptionResponse])
def get_all_jobs(db: Session = Depends(get_db)):
    """List all saved Job Descriptions."""
    return StorageService.list_job_descriptions(db)


@router.get("/jobs/{jd_id}", response_model=JobDescriptionResponse)
def get_job(jd_id: str, db: Session = Depends(get_db)):
    jd = StorageService.get_job_description(db, jd_id)
    if not jd:
        raise HTTPException(status_code=404, detail="Job description not found")
    return jd


# ----------------- SCREENING & MATCHING ENDPOINTS -----------------

@router.post("/screen", response_model=ShortlistResponse)
async def screen_candidates(
    request: ScreeningRequest,
    threshold: float = Query(7.0, ge=1.0, le=10.0),
    db: Session = Depends(get_db)
):
    """
    Screen candidate resumes against a Job Description [FR3, FR4, FR5, FR6].
    Computes 1-10 match score with AI justification and stores results.
    """
    jd = StorageService.get_job_description(db, request.jd_id)
    if not jd:
        raise HTTPException(status_code=404, detail="Job description not found.")

    # Get resumes to screen
    if request.resume_ids:
        resumes = [StorageService.get_resume(db, rid) for rid in request.resume_ids]
        resumes = [r for r in resumes if r is not None]
    else:
        resumes = StorageService.list_resumes(db, limit=200)

    if not resumes:
        raise HTTPException(status_code=400, detail="No resumes found to screen. Please upload resumes first.")

    jd_data = {
        "id": jd.id,
        "title": jd.title,
        "department": jd.department,
        "min_experience": jd.min_experience,
        "required_skills": jd.required_skills,
        "raw_text": jd.raw_text
    }

    # Perform evaluation on each resume
    for resume in resumes:
        resume_data = {
            "id": resume.id,
            "candidate_name": resume.candidate_name,
            "skills": resume.skills or [],
            "experience_years": resume.experience_years or 0.0,
            "education": resume.education or [],
            "past_roles": resume.past_roles or [],
            "summary": resume.summary or "",
            "raw_text": resume.raw_text
        }

        # Run semantic matching engine
        match_out = await MatchingEngine.compute_fit(
            resume_data=resume_data,
            jd_data=jd_data,
            provider=request.llm_provider,
            api_key=request.api_key
        )

        # Store result in DB (FR5)
        StorageService.save_match_result(
            db=db,
            resume_id=resume.id,
            jd_id=jd.id,
            match_output=match_out
        )

    # Return ranked shortlist
    return get_shortlist(jd_id=jd.id, threshold=threshold, db=db)


@router.get("/shortlist/{jd_id}", response_model=ShortlistResponse)
def get_shortlist(
    jd_id: str,
    threshold: float = Query(7.0, ge=1.0, le=10.0),
    db: Session = Depends(get_db)
):
    """
    Retrieve ranked candidate matches for a Job Description with threshold filtering [FR6].
    """
    jd = StorageService.get_job_description(db, jd_id)
    if not jd:
        raise HTTPException(status_code=404, detail="Job description not found.")

    raw_matches = StorageService.get_shortlist_for_jd(db, jd_id=jd_id)
    
    candidate_details = []
    shortlisted_count = 0

    for match in raw_matches:
        resume = match.resume
        if not resume:
            continue
            
        is_shortlisted = (match.score >= threshold)
        if is_shortlisted:
            shortlisted_count += 1
            
        candidate_details.append(CandidateMatchDetail(
            match_id=match.id,
            resume_id=resume.id,
            candidate_name=resume.candidate_name,
            email=resume.email,
            phone=resume.phone,
            score=match.score,
            justification=match.justification,
            matched_skills=match.matched_skills or [],
            missing_skills=match.missing_skills or [],
            candidate_skills=resume.skills or [],
            experience_years=resume.experience_years or 0.0,
            min_experience_required=jd.min_experience or 0.0,
            experience_fit=match.experience_fit or "meets",
            education=[EducationItem(**e) if isinstance(e, dict) else EducationItem(degree=str(e)) for e in (resume.education or [])],
            past_roles=[PastRoleItem(**r) if isinstance(r, dict) else PastRoleItem(title=str(r)) for r in (resume.past_roles or [])],
            strengths=match.strengths or [],
            concerns=match.concerns or [],
            created_at=match.created_at,
            is_shortlisted=is_shortlisted
        ))

    # Sort descending by score
    candidate_details.sort(key=lambda x: x.score, reverse=True)

    return ShortlistResponse(
        jd=JobDescriptionResponse.model_validate(jd),
        threshold=threshold,
        total_screened=len(candidate_details),
        shortlisted_count=shortlisted_count,
        candidates=candidate_details
    )


# ----------------- SEED SAMPLE DATA (1-CLICK TEST) -----------------

@router.post("/seed-sample-data")
async def seed_sample_data(db: Session = Depends(get_db)):
    """Seed realistic, pre-populated candidate resumes and job descriptions."""
    StorageService.clear_all(db)

    # 1. Create Sample Job Descriptions
    jd1 = JobDescriptionCreate(
        title="Senior Full-Stack Engineer (React & Python)",
        department="Engineering",
        min_experience=5.0,
        required_skills=["React.js", "Python", "FastAPI", "PostgreSQL", "Docker", "AWS", "TypeScript", "REST API"],
        raw_text="""Senior Full-Stack Engineer (React & Python)
Department: Engineering | Location: Remote / Hybrid | Experience: 5+ Years

About the Role:
We are looking for a Senior Full-Stack Engineer to architect, build, and scale high-performance web applications. You will collaborate closely with product and design to deliver intuitive user interfaces while maintaining rock-solid backend services.

Key Requirements:
- 5+ years of professional software engineering experience.
- Strong proficiency in modern React.js, TypeScript, and state management.
- Expertise in backend Python (FastAPI, Flask, or Django) and relational databases (PostgreSQL).
- Hands-on experience with containerization (Docker) and Cloud infrastructure (AWS / GCP).
- Experience with CI/CD pipelines, automated testing, and RESTful API architecture.
- Bachelor's degree in Computer Science or equivalent practical experience.
"""
    )
    saved_jd1 = StorageService.save_job_description(db, jd1)

    jd2 = JobDescriptionCreate(
        title="Lead Machine Learning Engineer",
        department="AI Research",
        min_experience=6.0,
        required_skills=["Python", "PyTorch", "TensorFlow", "NLP", "Large Language Models", "Docker", "Kubernetes", "Apache Spark"],
        raw_text="""Lead Machine Learning Engineer
Department: AI & Data Science | Experience: 6+ Years

We are seeking a Lead ML Engineer to spearhead our AI modeling initiatives, fine-tuning LLMs, and deploying scalable inference pipelines.

Key Responsibilities & Skills:
- 6+ years experience in applied ML, NLP, and Deep Learning.
- Expertise in PyTorch, TensorFlow, Transformers, and LLM orchestration.
- Distributed data processing with Apache Spark and container orchestration via Kubernetes.
"""
    )
    StorageService.save_job_description(db, jd2)

    # 2. Create Sample Candidates (Varied fit profiles)
    sample_candidates = [
        {
            "candidate_name": "Elena Rostova",
            "email": "elena.rostova@techmail.io",
            "phone": "+1 (555) 234-8901",
            "file_name": "elena_rostova_senior_fullstack.pdf",
            "skills": ["React.js", "TypeScript", "Python", "FastAPI", "PostgreSQL", "Docker", "AWS", "TailwindCSS", "GraphQL", "Redis"],
            "experience_years": 6.5,
            "education": [{"degree": "B.S. Computer Science", "institution": "University of Washington", "year": "2018", "field_of_study": "Computer Science"}],
            "past_roles": [
                {"title": "Senior Software Engineer", "company": "CloudScale Systems", "duration": "2021 - Present", "description": "Led full-stack rewrite using React, TypeScript, and FastAPI microservices on AWS ECS."},
                {"title": "Full Stack Developer", "company": "InnoSoft Labs", "duration": "2018 - 2021", "description": "Built reactive client portals with React and PostgreSQL databases."}
            ],
            "summary": "Accomplished Senior Full-Stack Engineer with 6.5 years of experience building resilient microservices and modern React applications.",
            "raw_text": "Elena Rostova\nEmail: elena.rostova@techmail.io | Phone: +1 (555) 234-8901\n\nSummary:\nSenior Full-Stack Engineer with 6.5 years experience in React, TypeScript, Python (FastAPI), and AWS cloud architectures.\n\nExperience:\nSenior Software Engineer, CloudScale Systems (2021-Present)\n- Architected React & FastAPI microservices on AWS.\n- Optimized PostgreSQL query throughput by 40% using Redis.\n\nEducation:\nB.S. in Computer Science - University of Washington (2018)"
        },
        {
            "candidate_name": "Marcus Vance",
            "email": "m.vance@devfrontier.com",
            "phone": "+1 (555) 902-1145",
            "file_name": "marcus_vance_staff_architect.pdf",
            "skills": ["Python", "FastAPI", "PostgreSQL", "Docker", "Kubernetes", "AWS", "Apache Kafka", "Go", "Architecture"],
            "experience_years": 9.0,
            "education": [{"degree": "M.S. Software Engineering", "institution": "Carnegie Mellon University", "year": "2015", "field_of_study": "Software Engineering"}],
            "past_roles": [
                {"title": "Lead Backend Architect", "company": "Aether Dynamics", "duration": "2019 - Present", "description": "Designed distributed real-time event streaming systems handling 50k RPS."}
            ],
            "summary": "Principal Backend & Distributed Systems Engineer with 9 years of experience. Heavy Python, Cloud, and DB expertise with lighter frontend focus.",
            "raw_text": "Marcus Vance\nEmail: m.vance@devfrontier.com\n\nExperience:\nPrincipal Backend Engineer (9 Years Experience)\nExpert in Python, FastAPI, Go, Docker, Kubernetes, AWS, PostgreSQL, Kafka. Scaled backends for enterprise SaaS."
        },
        {
            "candidate_name": "Aria Chen",
            "email": "aria.chen@frontendvibes.dev",
            "phone": "+1 (555) 489-3320",
            "file_name": "aria_chen_frontend_specialist.pdf",
            "skills": ["React.js", "TypeScript", "Next.js", "TailwindCSS", "JavaScript", "HTML5", "CSS3", "Figma", "REST API"],
            "experience_years": 4.0,
            "education": [{"degree": "B.A. Interactive Media & Design", "institution": "NYU", "year": "2020", "field_of_study": "Design & CS"}],
            "past_roles": [
                {"title": "Frontend Engineer", "company": "PixelCraft Studio", "duration": "2020 - Present", "description": "Crafted responsive web apps using React, Next.js, and TypeScript."}
            ],
            "summary": "Passionate Frontend Specialist with 4 years creating delightful React/TypeScript UIs. Expanding backend knowledge with Node and Python.",
            "raw_text": "Aria Chen\nEmail: aria.chen@frontendvibes.dev\n\nFrontend Engineer with 4 years experience in React, TypeScript, Next.js, and TailwindCSS. Basic exposure to Python and REST APIs."
        },
        {
            "candidate_name": "Devon Miller",
            "email": "devon.miller@juniorcode.net",
            "phone": "+1 (555) 778-9901",
            "file_name": "devon_miller_junior_dev.pdf",
            "skills": ["JavaScript", "HTML5", "CSS3", "Python", "Flask", "Git", "SQL"],
            "experience_years": 1.2,
            "education": [{"degree": "Full Stack Web Bootcamp", "institution": "General Assembly", "year": "2023", "field_of_study": "Software Engineering"}],
            "past_roles": [
                {"title": "Junior Developer Intern", "company": "StartUp Hub", "duration": "2023 - 2024", "description": "Assisted in building basic Flask APIs and styling web pages."}
            ],
            "summary": "Eager Junior Developer with 1+ year building hobby and internship projects in Python and JavaScript.",
            "raw_text": "Devon Miller\nJunior Developer\n1.2 Years Experience in Python, Flask, HTML, CSS, JavaScript. Looking for entry-level / junior software roles."
        },
        {
            "candidate_name": "Siddharth Nair",
            "email": "sid.nair@dataworks.ai",
            "phone": "+1 (555) 662-3490",
            "file_name": "sid_nair_data_scientist.pdf",
            "skills": ["Python", "PyTorch", "TensorFlow", "Pandas", "Scikit-Learn", "Machine Learning", "SQL", "Tableau"],
            "experience_years": 5.0,
            "education": [{"degree": "M.S. Data Science", "institution": "UT Austin", "year": "2019", "field_of_study": "Data Science"}],
            "past_roles": [
                {"title": "Data Scientist", "company": "Quantix Analytics", "duration": "2019 - Present", "description": "Trained predictive machine learning models in Python and PyTorch."}
            ],
            "summary": "Data Scientist with 5 years experience in statistical modeling and machine learning.",
            "raw_text": "Siddharth Nair\nData Scientist (5 Years Exp)\nSpecialized in Machine Learning, PyTorch, Python, SQL, Statistics. Seeking AI / Data Science roles."
        }
    ]

    saved_resumes = []
    for cand in sample_candidates:
        res = StorageService.save_resume(
            db=db,
            raw_text=cand["raw_text"],
            extracted=cand,
            file_name=cand["file_name"]
        )
        saved_resumes.append(res)

    # Automatically screen these sample candidates against JD 1
    jd1_data = {
        "id": saved_jd1.id,
        "title": saved_jd1.title,
        "department": saved_jd1.department,
        "min_experience": saved_jd1.min_experience,
        "required_skills": saved_jd1.required_skills,
        "raw_text": saved_jd1.raw_text
    }

    for resume in saved_resumes:
        r_data = {
            "id": resume.id,
            "candidate_name": resume.candidate_name,
            "skills": resume.skills or [],
            "experience_years": resume.experience_years or 0.0,
            "education": resume.education or [],
            "past_roles": resume.past_roles or [],
            "summary": resume.summary or "",
            "raw_text": resume.raw_text
        }
        match_out = await MatchingEngine.compute_fit(r_data, jd1_data)
        StorageService.save_match_result(db, resume.id, saved_jd1.id, match_out)

    return {
        "status": "success",
        "message": f"Seeded 2 Job Descriptions and {len(saved_resumes)} realistic candidate resumes with active match evaluations.",
        "default_jd_id": saved_jd1.id
    }


# ----------------- SYSTEM STATS & CONFIG -----------------

@router.get("/stats")
def get_system_stats(db: Session = Depends(get_db)):
    """Summary metrics for the recruiter dashboard."""
    total_resumes = db.query(ResumeModel).count()
    total_jobs = db.query(JobDescriptionModel).count()
    total_matches = db.query(MatchResultModel).count()
    shortlisted_count = db.query(MatchResultModel).filter(MatchResultModel.score >= 7.0).count()
    
    return {
        "total_resumes": total_resumes,
        "total_jobs": total_jobs,
        "total_screenings": total_matches,
        "shortlisted_candidates": shortlisted_count,
        "active_llm_provider": settings.DEFAULT_LLM_PROVIDER
    }


@router.post("/config/test-llm", response_model=LLMConfigTestResponse)
async def test_llm_connection(req: LLMConfigTestRequest):
    """Test user's LLM API key."""
    provider = req.provider.lower()
    if provider == "gemini":
        try:
            from google import genai
            client = genai.Client(api_key=req.api_key)
            response = client.models.generate_content(
                model='gemini-3.6-flash',
                contents="Reply with 'OK'",
            )
            return LLMConfigTestResponse(
                success=True,
                message="Google Gemini API key verified successfully!",
                model_name="gemini-3.6-flash"
            )
        except Exception as e:
            return LLMConfigTestResponse(
                success=False,
                message=f"Gemini verification failed: {str(e)}"
            )
            
    elif provider == "openai":
        try:
            from openai import OpenAI
            client = OpenAI(api_key=req.api_key)
            resp = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": "Reply with 'OK'"}],
                max_tokens=5
            )
            return LLMConfigTestResponse(
                success=True,
                message="OpenAI API key verified successfully!",
                model_name="gpt-4o-mini"
            )
        except Exception as e:
            return LLMConfigTestResponse(
                success=False,
                message=f"OpenAI verification failed: {str(e)}"
            )
            
    elif provider == "builtin":
        return LLMConfigTestResponse(
            success=True,
            message="Built-in High-Fidelity Semantic Engine is active and operational.",
            model_name="Builtin-Semantic-Matcher-v1"
        )
        
    return LLMConfigTestResponse(
        success=False,
        message=f"Unsupported provider '{req.provider}'"
    )
