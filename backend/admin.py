
from database.models import User, Company
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr, Field
from services.security import hash_password
from database.connection import get_db
from database.models import User
from backend.auth import get_current_user

router = APIRouter(
    prefix="/admin",
    tags=["Super Admin"]
)
class CreateStaffRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)
    role: str

# Super Admin access check
def verify_superadmin(current_user=Depends(get_current_user)):

    if current_user.role != "superadmin":
        raise HTTPException(
            status_code=403,
            detail="Super Admin access required"
        )

    return current_user


# Get all users
@router.get("/users")
def get_all_users(
    db: Session = Depends(get_db),
    admin=Depends(verify_superadmin)
):
    users = db.query(User).order_by(User.id.desc()).all()

    return [
        {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "phone": user.phone,
            "role": user.role,
            "is_active": user.is_active,
            "created_at": user.created_at
        }
        for user in users
    ]

# Activate / Deactivate User
@router.patch("/users/{user_id}/status")
def update_user_status(
    user_id: int,
    is_active: bool,
    db: Session = Depends(get_db),
    admin=Depends(verify_superadmin)
):
    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if user.id == admin.id and not is_active:
        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account"
        )

    user.is_active = is_active
    db.commit()
    db.refresh(user)

    return {
        "message": "User status updated successfully",
        "user_id": user.id,
        "is_active": user.is_active
    }

# Get All Companies
@router.get("/companies")
def get_all_companies(
    db: Session = Depends(get_db),
    admin=Depends(verify_superadmin)
):
    companies = db.query(Company).order_by(
        Company.id.desc()
    ).all()

    return [
        {
            "id": company.id,
            "company_name": company.company_name,
            "industry": company.industry,
            "website": company.website,
            "location": company.location,
            "description": company.description
        }
        for company in companies
    ]
# Create Company
class CreateCompanyRequest(BaseModel):
    company_name: str = Field(min_length=2, max_length=200)
    industry: str = Field(min_length=2, max_length=150)
    website: str | None = None
    location: str | None = None
    description: str | None = None


@router.post("/companies")
def create_company(
    data: CreateCompanyRequest,
    db: Session = Depends(get_db),
    admin=Depends(verify_superadmin)
):
    new_company = Company(
        company_name=data.company_name.strip(),
        industry=data.industry.strip(),
        website=data.website,
        location=data.location,
        description=data.description
    )

    db.add(new_company)
    db.commit()
    db.refresh(new_company)

    return {
        "message": "Company created successfully",
        "id": new_company.id,
        "company_name": new_company.company_name,
        "industry": new_company.industry,
        "website": new_company.website,
        "location": new_company.location
    }

# Get All HR and Admin Users
@router.get("/admins")
def get_admin_accounts(
    db: Session = Depends(get_db),
    admin=Depends(verify_superadmin)
):
    users = db.query(User).filter(
        User.role.in_(["admin", "hr"])
    ).order_by(User.id.desc()).all()

    return [
        {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "is_active": user.is_active,
            "created_at": user.created_at
        }
        for user in users
    ]

# Create HR / Admin Account
@router.post("/create-staff")
def create_staff(
    data: CreateStaffRequest,
    db: Session = Depends(get_db),
    admin=Depends(verify_superadmin)
):
    role = data.role.strip().lower()

    if role not in ["admin", "hr"]:
        raise HTTPException(
            status_code=400,
            detail="Role must be admin or hr"
        )

    email = str(data.email).lower().strip()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    new_user = User(
        full_name=data.full_name.strip(),
        email=email,
        password_hash=hash_password(data.password),
        role=role,
        is_active=True
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "Staff account created successfully",
        "id": new_user.id,
        "full_name": new_user.full_name,
        "email": new_user.email,
        "role": new_user.role,
        "is_active": new_user.is_active
    }

# Update HR / Admin Role
@router.patch("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    role: str,
    db: Session = Depends(get_db),
    admin=Depends(verify_superadmin)
):
    role = role.strip().lower()

    if role not in ["admin", "hr"]:
        raise HTTPException(
            status_code=400,
            detail="Role must be admin or hr"
        )

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if user.role == "superadmin":
        raise HTTPException(
            status_code=403,
            detail="Super Admin role cannot be changed"
        )

    user.role = role
    db.commit()
    db.refresh(user)

    return {
        "message": "User role updated successfully",
        "id": user.id,
        "role": user.role
    }

# Delete User
@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin=Depends(verify_superadmin)
):
    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if user.role == "superadmin":
        raise HTTPException(
            status_code=403,
            detail="Super Admin account cannot be deleted"
        )

    db.delete(user)
    db.commit()

    return {
        "message": "User deleted successfully",
        "user_id": user_id
    }

