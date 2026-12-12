
from backend.resume import router as resume_router
from sqlalchemy import text
from database.connection import Base, engine
from database import models
from backend.applications import router as applications_router
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.auth import router as auth_router
from backend.profile import router as profile_router
from backend.jobs import router as jobs_router
from backend.admin import router as admin_router
from backend.interviews import router as interviews_router
from backend.notifications import router as notifications_router

app = FastAPI(
    title="ResumeRanker AI",
    description="AI Powered Resume Screening and Recruitment Platform",
    version="1.0.0"
)
# CORS Configuration
app.add_middleware(
  CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173"
       ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)

app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(applications_router)
app.include_router(jobs_router)
app.include_router(admin_router)
app.include_router(resume_router)
app.include_router(interviews_router)
app.include_router(notifications_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to ResumeRanker AI!",
        "status": "Backend is running successfully"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.get("/db-health")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "success",
            "message": "Database connected successfully!"
        }

    except Exception as error:
        return {
            "status": "error",
            "message": str(error)
        }
