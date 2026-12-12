
import os
import shutil

from pathlib import Path
from pypdf import PdfReader
from docx import Document

from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from database.connection import get_db
from database.models import User, CandidateProfile, Resume
from backend.auth import get_current_user


router = APIRouter(
    prefix="/resume",
    tags=["Resume Upload"]
)

UPLOAD_DIR = Path("uploads/resumes")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


# Extract Text from PDF and DOCX
def extract_resume_text(file_path: Path) -> str:

    extension = file_path.suffix.lower()

    if extension == ".pdf":
        reader = PdfReader(str(file_path))

        return "\n".join(
            page.extract_text() or ""
            for page in reader.pages
        )

    elif extension == ".docx":
        document = Document(str(file_path))

        return "\n".join(
            paragraph.text
            for paragraph in document.paragraphs
        )

    return ""


# Candidate: Upload Resume
@router.post("/upload")
def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    if current_user.role != "candidate":
        raise HTTPException(
            status_code=403,
            detail="Only candidates can upload resumes"
        )

    candidate = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail="Please complete your profile first"
        )

    allowed_extensions = [".pdf", ".docx"]
    extension = Path(file.filename or "").suffix.lower()

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are allowed"
        )

    safe_filename = (
        f"candidate_{candidate.id}_"
        f"{os.path.basename(file.filename)}"
    )

    file_path = UPLOAD_DIR / safe_filename

    try:
        with file_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Extract resume text
        extracted_text = extract_resume_text(file_path)

        new_resume = Resume(
            candidate_id=candidate.id,
            file_name=safe_filename,
            file_path=str(file_path),
            extracted_text=extracted_text
        )

        db.add(new_resume)
        db.commit()
        db.refresh(new_resume)

        return {
            "message": "Resume uploaded successfully",
            "resume_id": new_resume.id,
            "file_name": new_resume.file_name,
            "text_extracted": bool(extracted_text.strip())
        }

    except Exception:
        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="Resume upload failed"
        )

    finally:
        file.file.close()


# HR/Admin: Download Resume
@router.get("/{resume_id}/download")
def download_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    if current_user.role not in ["hr", "admin", "superadmin"]:
        raise HTTPException(
            status_code=403,
            detail="Only HR or Admin can download resumes"
        )

    resume = db.query(Resume).filter(
        Resume.id == resume_id
    ).first()

    if not resume:
        raise HTTPException(
            status_code=404,
            detail="Resume not found"
        )

    file_path = Path(resume.file_path)

    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Resume file not found on server"
        )

    return FileResponse(
        path=str(file_path),
        filename=resume.file_name
    )
