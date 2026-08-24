# Smart Resume Screener 🚀

> **AI-Powered Semantic Resume Screening, Structured Data Extraction, and Explainable Candidate Ranking System.**

Built with **FastAPI**, **SQLAlchemy**, **Google Gemini 3.6 Flash / OpenAI**, and a **Senior Recruiter Dashboard (React + Vite + Tailwind CSS)**.

---

## 📌 1. Architecture Overview

```mermaid
graph TD
    UI[Recruiter Dashboard - React + Vite + Tailwind] --> API[FastAPI REST Backend]
    
    subgraph Ingestion & Structuring Pipeline
        API --> Parser[Multi-Format Parser - PDF / TXT / MD]
        Parser --> Extractor[Structured Entity Extractor - LLM / RegEx]
        Extractor --> DB[(SQLite Database - SQLAlchemy)]
    end
    
    subgraph Semantic Screening Engine
        API --> MatchEngine[Semantic Fit Matcher]
        MatchEngine --> LLM[Google Gemini 3.6 Flash / OpenAI]
        LLM --> MatchEngine
        MatchEngine --> DB
    end
    
    subgraph Ranking & Shortlisting
        DB --> ShortlistService[Reactive Shortlist Filter]
        ShortlistService --> UI
    end
```

---

## ✨ 2. Key Features

- **Multi-Format Resume Ingestion (FR1)**: Seamless drag-and-drop batch upload for **PDF**, **TXT**, and **Markdown** resumes.
- **Structured Entity Extraction (FR2)**: Extracts candidate name, email, phone, skills taxonomy, total years of experience, education degrees, and past work history.
- **Semantic LLM Fit Scoring (FR3, FR4)**: Evaluates semantic relevance on a **1.0 to 10.0 scale** with multi-sentence **explainable justifications**, highlighting strengths and skill gaps.
- **Persistent Storage (FR5)**: Relational database storage with SQLAlchemy for parsed resumes, job descriptions, match scores, and justifications.
- **Interactive Shortlist Matrix (FR6)**: Configurable threshold slider (e.g. `Score ≥ 7.0`) with real-time candidate classification, top-match podium, and deep-dive evaluation modals.
- **Export Capabilities**: One-click export to **CSV** and **JSON** reports.

---

## 🛠️ 3. Quick Start & Setup

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** & `npm`

### 1. Backend Setup
```bash
# 1. Navigate to project root
cd "Smart resume Screener"

# 2. Install backend dependencies
pip install -r backend/requirements.txt

# 3. Configure your API key in .env
# GEMINI_API_KEY=your_gemini_api_key

# 4. Start FastAPI server
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
*Backend runs at: `http://127.0.0.1:8000` (Swagger docs at `/docs`)*

### 2. Frontend Setup
```bash
# 1. Navigate to frontend
cd frontend

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev
```
*Frontend opens at: `http://localhost:5173`*

---

## 🧠 4. LLM Prompts & Rubrics

### A. Resume Entity Extraction Prompt
```text
You are an expert ATS recruitment parser. Extract structured candidate information from the resume below.
Return ONLY valid JSON matching this schema:
{
  "candidate_name": "Full Name",
  "email": "email@example.com",
  "phone": "phone number",
  "skills": ["Skill1", "Skill2", ...],
  "experience_years": 5.0,
  "education": [{"degree": "B.S. CS", "institution": "University", "year": "2020"}],
  "past_roles": [{"title": "Role", "company": "Company", "duration": "2020-2023", "description": "..."}],
  "summary": "Brief bio"
}
```

### B. Semantic Match Scoring Prompt
```text
You are a Lead Technical Hiring Evaluator.
Evaluate the candidate's resume against the Job Description.

Scoring Rubric:
- 9.0–10.0: Exceptional match (exceeds skills, perfect experience, leadership)
- 7.0–8.9: Strong shortlist candidate (meets core skills, adequate seniority)
- 5.0–6.9: Moderate fit (some transferable skills, missing key proficiencies)
- 1.0–4.9: Weak / Poor fit (significant disconnect in tech stack or seniority)

Return valid JSON with:
- score (Float 1.0 - 10.0)
- justification (2-3 sentence executive recruiter justification)
- matched_skills (List[str])
- missing_skills (List[str])
- strengths (List[str])
- concerns (List[str])
```

---

## 📡 5. REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/resumes/upload` | Upload & parse batch PDF/TXT resumes |
| `GET` | `/api/resumes` | List all parsed resumes in candidate pool |
| `DELETE` | `/api/resumes/{id}` | Delete a single candidate resume |
| `DELETE` | `/api/resumes` | Clear all resumes from candidate pool |
| `POST` | `/api/jobs` | Create a new Job Description |
| `GET` | `/api/jobs` | List saved Job Descriptions |
| `POST` | `/api/screen` | Execute semantic AI screening against a JD |
| `GET` | `/api/shortlist/{jd_id}` | Get ranked candidates with threshold filter |
| `POST` | `/api/config/test-llm` | Test & verify LLM API key |
| `POST` | `/api/seed-sample-data` | (Optional) Seed demo candidate pool & JDs |

---

## 🧪 6. Automated Tests
Run the test suite with pytest:
```bash
pytest backend/tests/test_screener.py -v
```
