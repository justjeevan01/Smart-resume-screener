import pytest
import io
from fastapi.testclient import TestClient
from backend.main import app
from backend.app.services.parser_service import ResumeParserService
from backend.app.services.llm_provider import BuiltinSemanticEngine, normalize_skill
from backend.app.services.extraction_service import ResumeExtractionService

client = TestClient(app)

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_text_parser_and_cleaning():
    raw_sample = "• John Doe\n\n\n- Experience: 5 years in Python & React\x00\n\xa0- Education: B.S. CS"
    cleaned = ResumeParserService.clean_text(raw_sample)
    assert "John Doe" in cleaned
    assert "\x00" not in cleaned
    assert "\xa0" not in cleaned

def test_normalize_skills():
    assert normalize_skill("JS") == "javascript"
    assert normalize_skill("ReactJS") == "react.js"
    assert normalize_skill("K8s") == "kubernetes"
    assert normalize_skill("Postgres") == "postgresql"

def test_builtin_semantic_engine():
    resume = {
        "candidate_name": "Alice Smith",
        "skills": ["React.js", "TypeScript", "Python", "FastAPI", "PostgreSQL", "Docker", "AWS"],
        "experience_years": 6.0,
        "education": [{"degree": "B.S. in Computer Science"}]
    }
    jd = {
        "title": "Senior Full-Stack Developer",
        "min_experience": 5.0,
        "required_skills": ["React.js", "Python", "FastAPI", "PostgreSQL", "AWS"]
    }
    result = BuiltinSemanticEngine.evaluate_fit(resume, jd)
    assert result["score"] >= 7.0
    assert len(result["matched_skills"]) >= 4
    assert "Alice Smith" in result["justification"]
    assert result["experience_fit"] == "exceeds" or result["experience_fit"] == "meets"

def test_seed_and_shortlist_flow():
    # 1. Seed sample data
    seed_res = client.post("/api/seed-sample-data")
    assert seed_res.status_code == 200
    jd_id = seed_res.json()["default_jd_id"]

    # 2. Get shortlist with default threshold (7.0)
    res = client.get(f"/api/shortlist/{jd_id}?threshold=7.0")
    assert res.status_code == 200
    data = res.json()
    assert data["total_screened"] >= 5
    assert data["shortlisted_count"] >= 1
    
    # Check ranking order (descending by score)
    scores = [c["score"] for c in data["candidates"]]
    assert scores == sorted(scores, reverse=True)
    
    # Check top candidate details
    top_candidate = data["candidates"][0]
    assert top_candidate["score"] >= 7.0
    assert top_candidate["is_shortlisted"] is True
    assert len(top_candidate["justification"]) > 10

def test_job_description_creation():
    jd_payload = {
        "title": "DevOps Engineer",
        "department": "Infrastructure",
        "min_experience": 4.0,
        "required_skills": ["Docker", "Kubernetes", "Terraform", "AWS"],
        "raw_text": "Looking for DevOps Engineer with Docker, Kubernetes, Terraform, and AWS skills."
    }
    res = client.post("/api/jobs", json=jd_payload)
    assert res.status_code == 200
    assert res.json()["title"] == "DevOps Engineer"

def test_resume_text_upload():
    sample_resume_text = b"John Architect\nEmail: john@example.com\n\nExperience: 8 years in Python, FastAPI, Docker, Kubernetes.\nEducation: B.S. CS"
    response = client.post(
        "/api/resumes/upload",
        files=[("files", ("john_resume.txt", sample_resume_text, "text/plain"))]
    )
    assert response.status_code == 200
    records = response.json()
    assert len(records) == 1
    assert "John" in records[0]["candidate_name"]
    assert records[0]["experience_years"] >= 1.0
