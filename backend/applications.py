
import re

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.connection import get_db
from database.models import (
    User,
    CandidateProfile,
    Application,
    Job,
    Company,
    Resume
)
from backend.auth import get_current_user


router = APIRouter(
    prefix="/applications",
    tags=["Candidate Applications"]
)


# ATS: Calculate Resume and Job Skills Match
def calculate_ats_score(resume_text, required_skills):

    if not resume_text or not required_skills:
        return 0

    if isinstance(required_skills, str):
        skills = re.split(r"[,;\n|]", required_skills)
    elif isinstance(required_skills, list):
        skills = required_skills
    else:
        return 0

    skills = [
        str(skill).strip()
        for skill in skills
        if str(skill).strip()
    ]

    if not skills:
        return 0

    resume_text = resume_text.lower()

    matched_skills = 0

    for skill in skills:
        pattern = (
            r"(?<![a-z0-9])"
            + re.escape(skill.lower())
            + r"(?![a-z0-9])"
        )

        if re.search(pattern, resume_text):
            matched_skills += 1

    score = (matched_skills / len(skills)) * 100

    return round(score, 2)


# 1. Candidate: View My Applications
@router.get("/my")
def get_my_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    if current_user.role != "candidate":
        raise HTTPException(
            status_code=403,
            detail="Candidate access only"
        )

    candidate = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()

    if not candidate:
        return []

    applications = (
        db.query(Application, Job, Company)
        .join(Job, Application.job_id == Job.id)
        .outerjoin(Company, Job.company_id == Company.id)
        .filter(Application.candidate_id == candidate.id)
        .order_by(Application.applied_at.desc())
        .all()
    )

    results = []

    for application, job, company in applications:
        results.append({
            "application_id": application.id,
            "job_title": job.title,
            "company_name": company.company_name if company else "Company",
            "ats_score": application.ats_score,
            "status": application.status,
            "applied_at": (
                application.applied_at.isoformat()
                if application.applied_at else None
            )
        })

    return results


# 2. Candidate: Attach Latest Resume and Calculate ATS Score
@router.post("/attach-latest-resume")
def attach_latest_resume(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    if current_user.role != "candidate":
        raise HTTPException(
            status_code=403,
            detail="Candidate access only"
        )

    candidate = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail="Candidate profile not found"
        )

    latest_resume = db.query(Resume).filter(
        Resume.candidate_id == candidate.id
    ).order_by(Resume.uploaded_at.desc()).first()

    if not latest_resume:
        raise HTTPException(
            status_code=404,
            detail="Please upload your resume first"
        )

    applications = db.query(Application).filter(
        Application.candidate_id == candidate.id
    ).all()

    updated_count = 0

    for application in applications:

        job = db.query(Job).filter(
            Job.id == application.job_id
        ).first()

        if not job:
            continue

        application.resume_id = latest_resume.id

        application.ats_score = calculate_ats_score(
            latest_resume.extracted_text,
            job.required_skills
        )

        updated_count += 1

    db.commit()

    return {
        "message": "Resume attached and ATS screening completed",
        "resume_id": latest_resume.id,
        "applications_updated": updated_count
    }


# 3. HR/Admin: View All Applications
@router.get("/all")
def get_all_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    if current_user.role not in ["hr", "admin", "superadmin"]:
        raise HTTPException(
            status_code=403,
            detail="HR access only"
        )

    applications = (
        db.query(Application, Job, CandidateProfile, User, Resume)
        .join(Job, Application.job_id == Job.id)
        .join(
            CandidateProfile,
            Application.candidate_id == CandidateProfile.id
        )
        .join(User, CandidateProfile.user_id == User.id)
        .outerjoin(Resume, Application.resume_id == Resume.id)
        .order_by(Application.applied_at.desc())
        .all()
    )

    results = []

    for application, job, candidate, user, resume in applications:

        results.append({
            "application_id": application.id,
            "candidate_name": user.full_name,
            "candidate_email": user.email,
            "job_title": job.title,
            "ats_score": application.ats_score,
            "status": application.status,
            "resume_id": resume.id if resume else None,
            "resume_file_name": resume.file_name if resume else None,
            "has_resume": resume is not None,
            "applied_at": (
                application.applied_at.isoformat()
                if application.applied_at else None
            )
        })

    return results


# 4. HR/Admin: Update Application Status
@router.patch("/{application_id}/status")
def update_application_status(
    application_id: int,
    status: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    if current_user.role not in ["hr", "admin", "superadmin"]:
        raise HTTPException(
            status_code=403,
            detail="HR access only"
        )

    allowed_statuses = [
        "Applied",
        "Shortlisted",
        "Interview",
        "Selected",
        "Rejected"
    ]

    if status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid application status"
        )

    application = db.query(Application).filter(
        Application.id == application_id
    ).first()

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    application.status = status

    db.commit()
    db.refresh(application)

    return {
        "message": "Application status updated successfully",
        "application_id": application.id,
        "status": application.status
    }


# 5. Candidate: Apply for a Job
@router.post("/{job_id}/apply")
def apply_for_job(
    job_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    if current_user.role != "candidate":
        raise HTTPException(
            status_code=403,
            detail="Only candidates can apply for jobs"
        )

    candidate = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail="Please complete your candidate profile first"
        )

    job = db.query(Job).filter(
        Job.id == job_id,
        Job.is_active == True
    ).first()

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job not found or no longer active"
        )

    existing_application = db.query(Application).filter(
        Application.candidate_id == candidate.id,
        Application.job_id == job_id
    ).first()

    if existing_application:
        raise HTTPException(
            status_code=400,
            detail="You have already applied for this job"
        )

    # Get candidate's latest resume, if available
    latest_resume = db.query(Resume).filter(
        Resume.candidate_id == candidate.id
    ).order_by(Resume.uploaded_at.desc()).first()

    resume_id = latest_resume.id if latest_resume else None

    ats_score = 0

    if latest_resume:
        ats_score = calculate_ats_score(
            latest_resume.extracted_text,
            job.required_skills
        )

    new_application = Application(
        candidate_id=candidate.id,
        job_id=job_id,
        resume_id=resume_id,
        ats_score=ats_score,
        status="Applied"
    )

    db.add(new_application)
    db.commit()
    db.refresh(new_application)

    return {
        "message": "Application submitted successfully",
        "application_id": new_application.id,
        "job_id": job_id,
        "ats_score": new_application.ats_score,
        "status": new_application.status
    }
