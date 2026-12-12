
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.connection import get_db
from database.models import User, Job, Company
from backend.auth import get_current_user

router = APIRouter(
    prefix="/jobs",
    tags=["Job Portal"]
)


# HR: Create a new job
@router.post("/create")
def create_job(
    title: str,
    description: str,
    required_skills: str,
    experience_required: str,
    job_type: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Only HR or Admin can post jobs"
        )

    company = db.query(Company).first()

    if not company:
        raise HTTPException(
            status_code=404,
            detail="Company not found. Please create a company first."
        )

    new_job = Job(
        company_id=company.id,
        title=title,
        description=description,
        required_skills=required_skills,
        experience_required=experience_required,
        job_type=job_type,
        is_active=True

    )

    db.add(new_job)
    db.commit()
    db.refresh(new_job)

    return {
        "message": "Job posted successfully",
        "job_id": new_job.id,
        "title": new_job.title
    }


# Public: Get all active jobs
@router.get("/")
def get_all_jobs(
    db: Session = Depends(get_db)
):
    jobs = db.query(Job).filter(
        Job.is_active == True
    ).all()

    results = []

    for job in jobs:
        company = db.query(Company).filter(
            Company.id == job.company_id
        ).first()

        results.append({
            "id": job.id,
            "title": job.title,
            "description": job.description,
            "required_skills": job.required_skills,
            "experience_required": job.experience_required,
            "job_type": job.job_type,
            "company_name": company.company_name if company else "Company"
        })

    return results
