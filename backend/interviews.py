
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.connection import get_db
from database.models import (
    Interview,
    Application,
    CandidateProfile,
    User,
    Job
)
from backend.auth import get_current_user


router = APIRouter(
    prefix="/interviews",
    tags=["Interviews"]
)


def check_hr_access(current_user):
    if current_user.role not in ["hr", "admin", "superadmin"]:
        raise HTTPException(
            status_code=403,
            detail="Only HR or admin can manage interviews."
        )


# HR: Schedule a new interview
@router.post("/create")
def create_interview(
    application_id: int,
    scheduled_at: datetime,
    interview_type: str = "Online",
    meeting_link: str = "",
    notes: str = "",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    check_hr_access(current_user)

    application = db.query(Application).filter(
        Application.id == application_id
    ).first()

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found."
        )

    interview = Interview(
        application_id=application_id,
        scheduled_at=scheduled_at,
        interview_type=interview_type,
        meeting_link=meeting_link,
        notes=notes,
        status="Scheduled"
    )

    application.status = "Interview"

    db.add(interview)
    db.commit()
    db.refresh(interview)

    return {
        "message": "Interview scheduled successfully!",
        "interview_id": interview.id,
        "application_id": interview.application_id,
        "scheduled_at": interview.scheduled_at,
        "status": interview.status
    }


# HR: View all scheduled interviews
@router.get("/all")
def get_all_interviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    check_hr_access(current_user)

    interviews = (
        db.query(
            Interview,
            Application,
            CandidateProfile,
            User,
            Job
        )
        .join(
            Application,
            Interview.application_id == Application.id
        )
        .join(
            CandidateProfile,
            Application.candidate_id == CandidateProfile.id
        )
        .join(
            User,
            CandidateProfile.user_id == User.id
        )
        .join(
            Job,
            Application.job_id == Job.id
        )
        .order_by(Interview.scheduled_at.desc())
        .all()
    )

    return [
        {
            "interview_id": interview.id,
            "application_id": application.id,
            "candidate_name": candidate.full_name,
            "candidate_email": candidate.email,
            "job_title": job.title,
            "scheduled_at": interview.scheduled_at,
            "interview_type": interview.interview_type,
            "meeting_link": interview.meeting_link,
            "notes": interview.notes,
            "status": interview.status
        }
        for interview, application, profile, candidate, job in interviews
    ]


# Candidate: View own interviews
@router.get("/my")
def get_my_interviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "candidate":
        raise HTTPException(
            status_code=403,
            detail="Candidate access only."
        )

    profile = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()

    if not profile:
        return []

    interviews = (
        db.query(Interview, Application, Job)
        .join(
            Application,
            Interview.application_id == Application.id
        )
        .join(
            Job,
            Application.job_id == Job.id
        )
        .filter(Application.candidate_id == profile.id)
        .order_by(Interview.scheduled_at.desc())
        .all()
    )

    return [
        {
            "interview_id": interview.id,
            "job_title": job.title,
            "scheduled_at": interview.scheduled_at,
            "interview_type": interview.interview_type,
            "meeting_link": interview.meeting_link,
            "notes": interview.notes,
            "status": interview.status
        }
        for interview, application, job in interviews
    ]
