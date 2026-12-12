
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from database.connection import get_db
from database.models import User, CandidateProfile
from backend.auth import get_current_user


router = APIRouter(
    prefix="/profile",
    tags=["Candidate Profile"]
)


# Profile Update Request
class ProfileUpdate(BaseModel):
    phone: Optional[str] = Field(default=None, max_length=20)
    location: Optional[str] = Field(default=None, max_length=255)
    education: Optional[str] = Field(default=None, max_length=255)
    college: Optional[str] = Field(default=None, max_length=255)
    graduation_year: Optional[str] = Field(default=None, max_length=4)
    experience_level: Optional[str] = Field(default=None, max_length=100)
    skills: Optional[str] = None


# Get Candidate Profile
@router.get("/me")
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    if current_user.role != "candidate":
        raise HTTPException(
            status_code=403,
            detail="Candidate access only"
        )

    profile = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()

    return {
        "full_name": current_user.full_name,
        "email": current_user.email,
        "phone": current_user.phone,
        "location": profile.location if profile else None,
        "education": profile.education if profile else None,
        "college": profile.college if profile else None,
        "graduation_year": profile.graduation_year if profile else None,
        "experience_level": profile.experience_level if profile else None,
        "skills": profile.skills if profile else None
    }


# Update Candidate Profile
@router.put("/me")
def update_profile(
    data: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    if current_user.role != "candidate":
        raise HTTPException(
            status_code=403,
            detail="Candidate access only"
        )

    profile = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()

    if profile is None:
        profile = CandidateProfile(
            user_id=current_user.id
        )
        db.add(profile)

    update_data = data.model_dump(exclude_unset=True)

    if "phone" in update_data:
        current_user.phone = update_data.pop("phone")

    for field, value in update_data.items():
        setattr(profile, field, value)

    try:
        db.commit()
        db.refresh(current_user)
        db.refresh(profile)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This phone number is already registered."
        )

    return {
        "message": "Profile updated successfully",
        "full_name": current_user.full_name,
        "email": current_user.email,
        "phone": current_user.phone,
        "location": profile.location,
        "education": profile.education,
        "college": profile.college,
        "graduation_year": profile.graduation_year,
        "experience_level": profile.experience_level,
        "skills": profile.skills
    }
