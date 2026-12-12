
from datetime import datetime

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    UniqueConstraint
)

from database.connection import Base


# 1. USERS TABLE
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    phone = Column(String(20), unique=True, nullable=True)
    password_hash = Column(String(255), nullable=False)

    role = Column(String(30), default="candidate", nullable=False)
    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime, default=datetime.utcnow)


# 2. COMPANIES TABLE
class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(200), nullable=False)
    industry = Column(String(150))
    website = Column(String(255))
    location = Column(String(255))
    description = Column(Text)

    created_at = Column(DateTime, default=datetime.utcnow)


# 3. JOBS TABLE
class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"))

    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    required_skills = Column(Text)
    experience_required = Column(String(100))
    job_type = Column(String(50))

    openings = Column(Integer, default=1)
    is_active = Column(Boolean, default=True)




# 4. CANDIDATE PROFILES TABLE
class CandidateProfile(Base):
    __tablename__ = "candidate_profiles"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        unique=True,
        nullable=False
    )

    education = Column(String(255))
    skills = Column(Text)
    experience_years = Column(Float, default=0)

    location = Column(String(255))
    college = Column(String(255))
    graduation_year = Column(String(4))
    experience_level = Column(String(100))

    linkedin_url = Column(String(255))
    github_url = Column(String(255))
    portfolio_url = Column(String(255))

    created_at = Column(DateTime, default=datetime.utcnow)


# 5. RESUMES TABLE
class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(
        Integer,
        ForeignKey("candidate_profiles.id"),
        nullable=False
    )

    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    extracted_text = Column(Text)

    uploaded_at = Column(DateTime, default=datetime.utcnow)


# 6. APPLICATIONS TABLE
class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)

    candidate_id = Column(
        Integer,
        ForeignKey("candidate_profiles.id"),
        nullable=False
    )

    job_id = Column(
        Integer,
        ForeignKey("jobs.id"),
        nullable=False
    )

    resume_id = Column(Integer, ForeignKey("resumes.id"))

    ats_score = Column(Float, default=0)
    status = Column(String(50), default="Applied")

    applied_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint(
            "candidate_id",
            "job_id",
            name="unique_candidate_job"
        ),
    )


# 7. INTERVIEWS TABLE
class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)

    application_id = Column(
        Integer,
        ForeignKey("applications.id"),
        nullable=False
    )

    scheduled_at = Column(DateTime, nullable=False)
    interview_type = Column(String(50), default="Online")
    meeting_link = Column(String(500))
    notes = Column(Text)
    status = Column(String(50), default="Scheduled")

    created_at = Column(DateTime, default=datetime.utcnow)

# 8. OTP VERIFICATION TABLE
class OTPVerification(Base):

    __tablename__ = "otp_verifications"

    id = Column(Integer, primary_key=True, index=True)

    identifier = Column(String(255), nullable=False, index=True)
    otp_hash = Column(String(255), nullable=False)

    purpose = Column(String(50), nullable=False)

    expires_at = Column(DateTime, nullable=False)

    attempts = Column(Integer, default=0)
    is_verified = Column(Boolean, default=False)

    created_at = Column(DateTime, default=datetime.utcnow)

# 9. NOTIFICATIONS TABLE
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), default="General")
    is_read = Column(Boolean, default=False)

    created_at = Column(DateTime, default=datetime.utcnow)
