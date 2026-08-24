import os
from pathlib import Path

def create_sample_files():
    sample_dir = Path("backend/sample_resumes")
    sample_dir.mkdir(parents=True, exist_ok=True)
    
    samples = {
        "candidate_1_sarah_jenkins_senior_fullstack.txt": """Sarah Jenkins
Email: sarah.jenkins@devcraft.io | Phone: +1 (555) 432-8765 | San Francisco, CA
LinkedIn: linkedin.com/in/sarahjenkins-dev | GitHub: github.com/sarahjenkins

PROFESSIONAL SUMMARY
Senior Full-Stack Engineer with 6+ years of experience architecting and delivering cloud-native web applications using React, TypeScript, Python (FastAPI/Django), and PostgreSQL. Proven leader in optimizing high-throughput distributed systems, microservices, and CI/CD pipelines on AWS.

CORE COMPETENCIES & TECHNICAL SKILLS
- Languages & Frameworks: TypeScript, JavaScript (ES6+), Python, React.js, Next.js, FastAPI, Node.js, HTML5, CSS3, TailwindCSS
- Databases & Caching: PostgreSQL, MySQL, Redis, MongoDB, SQLAlchemy
- Cloud & DevOps: AWS (ECS, S3, RDS, Lambda), Docker, Kubernetes, GitHub Actions, Terraform
- Architecture & Practices: RESTful APIs, GraphQL, Microservices, Micro-frontends, TDD, Agile/Scrum

PROFESSIONAL EXPERIENCE
Senior Full-Stack Engineer | NexusCloud Systems | 2021 – Present
- Architected enterprise multi-tenant dashboard in React.js and TypeScript, reducing initial load latency by 45%.
- Designed and scaled 12+ FastAPI microservices on AWS ECS communicating via Kafka and PostgreSQL.
- Spearheaded adoption of automated CI/CD with Docker and GitHub Actions, cutting release deployment cycle from 2 hours to 8 minutes.

Full Stack Software Engineer | Velocity Labs | 2018 – 2021
- Developed interactive web features using React, Redux, and Python backends serving 500k monthly active users.
- Optimized complex SQL queries and indexed database tables in PostgreSQL, boosting API response times by 35%.

EDUCATION
Bachelor of Science in Computer Science (B.S.)
University of California, Berkeley | 2014 – 2018 | GPA: 3.85
""",
        "candidate_2_david_kim_backend_architect.txt": """David Kim
Email: david.kim@cloudcore.tech | Phone: +1 (555) 819-2033 | Seattle, WA

SUMMARY
Principal Backend & Distributed Systems Engineer with 8+ years specializing in Python, Go, PostgreSQL, Kafka, and Kubernetes infrastructure on AWS. Strong expertise in building microservices and event-driven architectures.

TECHNICAL EXPERTISE
- Backend: Python (FastAPI, Flask, Celery), Go (Golang), C++, REST API, gRPC
- Data & Storage: PostgreSQL, Redis, Elasticsearch, Apache Kafka
- Infrastructure: Docker, Kubernetes, AWS, Terraform, Linux, Helm
- Light exposure to Frontend (HTML, basic JavaScript)

WORK EXPERIENCE
Staff Backend Engineer | HyperScale Data | 2020 – Present
- Designed real-time event pipeline processing 100M+ events/day using Python, Kafka, and PostgreSQL.
- Reduced infrastructure cloud spend by 28% through Docker container optimization on Kubernetes.

Senior Backend Developer | Apex Cloud Solutions | 2016 – 2020
- Built RESTful and gRPC services in Python and Go with PostgreSQL.

EDUCATION
Master of Science (M.S.) in Software Engineering
Carnegie Mellon University | 2014 – 2016
""",
        "candidate_3_maya_patel_junior_frontend.txt": """Maya Patel
Email: maya.patel@creativeweb.dev | Phone: +1 (555) 304-9912 | Austin, TX

OBJECTIVE
Motivated Junior Frontend Developer with 1.5 years experience in JavaScript, React.js, and CSS styling. Seeking to expand full-stack skill set.

TECHNICAL SKILLS
- Frontend: JavaScript, React.js, HTML5, CSS3, TailwindCSS, Figma
- Tools: Git, VS Code, npm
- Minor backend exposure: Basic Python scripts, SQLite

EXPERIENCE
Junior Web Developer | PixelCraft Media | 2023 – Present
- Built landing pages and UI components using React.js and TailwindCSS.
- Collaborated with UI/UX designers to translate Figma mockups into pixel-perfect pages.

EDUCATION
Bachelor of Arts in Interactive Media & Web Design
University of Texas at Austin | 2019 – 2023
"""
    }
    
    for filename, content in samples.items():
        file_path = sample_dir / filename
        file_path.write_text(content.strip(), encoding="utf-8")
        print(f"Created: {file_path}")

if __name__ == "__main__":
    create_sample_files()
