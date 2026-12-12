
import jwt
from datetime import datetime

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status
)

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from database.connection import get_db
from database.models import User, OTPVerification

from backend.schemas import (
    RegisterRequest,
    LoginRequest,
    OTPRequest,
    OTPVerifyRequest,
    TokenResponse,
    UserResponse,
    PasswordResetRequest,
    PasswordResetVerifyRequest,
    PasswordResetConfirmRequest
)

from services.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
    create_password_reset_token,
    decode_password_reset_token
)

from services.otp_service import (
    create_otp,
    verify_otp
)

from services.email_service import send_otp_email


# Authentication Router
router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

bearer_scheme = HTTPBearer(auto_error=False)

# GET CURRENT LOGGED-IN USER
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    try:
        payload = decode_access_token(
            credentials.credentials
        )

        user_id = int(payload["sub"])

    except (jwt.InvalidTokenError, ValueError, KeyError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="User not found or inactive"
        )

    return user


# 1. CANDIDATE REGISTRATION
@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    data: RegisterRequest,
    db: Session = Depends(get_db)
):

    email = str(data.email).lower().strip()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    phone = data.phone.strip() if data.phone else None
    phone = phone or None

    user = User(
        full_name=data.full_name.strip(),
        email=email,
        phone=phone,
        password_hash=hash_password(data.password),
        role="candidate"
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email or phone number already registered"
        )

    return user


# 2. HR / ADMIN EMAIL AND PASSWORD LOGIN
@router.post(
    "/login",
    response_model=TokenResponse
)
def login_user(
    data: LoginRequest,
    db: Session = Depends(get_db)
):

    email = str(data.email).lower().strip()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if user.role == "candidate":
        raise HTTPException(
            status_code=403,
            detail="Candidates must login using OTP"
        )

    if not verify_password(
        data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account is inactive"
        )

    access_token = create_access_token(
        user_id=user.id,
        role=user.role
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# 3. REQUEST CANDIDATE EMAIL OTP
@router.post("/request-otp")
def request_otp(
    data: OTPRequest,
    db: Session = Depends(get_db)
):

    identifier = data.identifier.strip()

    # Mobile OTP will be connected later
    if "@" not in identifier:
        raise HTTPException(
            status_code=501,
            detail="Mobile OTP service is not configured yet."
        )

    email = identifier.lower()

    user = db.query(User).filter(
        User.email == email,
        User.role == "candidate"
    ).first()

    # Generic response avoids revealing account existence
    if not user or not user.is_active:
        return {
            "message": "If an eligible account exists, an OTP has been sent."
        }

    otp = create_otp(
        db=db,
        identifier=email,
        purpose="candidate_login"
    )

    try:
        send_otp_email(
            receiver_email=email,
            otp=otp
        )

    except (ValueError, RuntimeError):
        db.query(OTPVerification).filter(
            OTPVerification.identifier == email,
            OTPVerification.purpose == "candidate_login"
        ).delete()

        db.commit()

        raise HTTPException(
            status_code=503,
            detail="Unable to send OTP. Please check email service configuration."
        )

    return {
        "message": "If an eligible account exists, an OTP has been sent."
    }


# 4. VERIFY CANDIDATE EMAIL OTP
@router.post(
    "/verify-otp",
    response_model=TokenResponse
)
def verify_candidate_otp(
    data: OTPVerifyRequest,
    db: Session = Depends(get_db)
):

    identifier = data.identifier.strip()

    if "@" not in identifier:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address."
        )

    email = identifier.lower()

    user = db.query(User).filter(
        User.email == email,
        User.role == "candidate"
    ).first()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired OTP."
        )

    is_valid = verify_otp(
        db=db,
        identifier=email,
        otp=data.otp,
        purpose="candidate_login"
    )

    if not is_valid:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired OTP."
        )

    access_token = create_access_token(
        user_id=user.id,
        role=user.role
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }

# 5. REQUEST PASSWORD RESET OTP
@router.post("/password-reset/request-otp")
def request_password_reset_otp(
    data: PasswordResetRequest,
    db: Session = Depends(get_db)
):

    email = str(data.email).lower().strip()

    user = db.query(User).filter(
        User.email == email,
        User.role.in_(["hr", "admin", "superadmin"]),
        User.is_active == True
    ).first()

    # Account existence will not be revealed
    generic_response = {
        "message": "If an eligible account exists, an OTP has been sent."
    }

    if not user:
        return generic_response

    otp = create_otp(
        db=db,
        identifier=email,
        purpose="password_reset"
    )

    try:
        send_otp_email(
            receiver_email=email,
            otp=otp,
            purpose="password_reset"
        )

    except (ValueError, RuntimeError):
        db.query(OTPVerification).filter(
            OTPVerification.identifier == email,
            OTPVerification.purpose == "password_reset"
        ).delete()

        db.commit()

        raise HTTPException(
            status_code=503,
            detail="Unable to send reset OTP. Please try again later."
        )

    return generic_response


# 6. VERIFY PASSWORD RESET OTP
@router.post("/password-reset/verify-otp")
def verify_password_reset_otp(
    data: PasswordResetVerifyRequest,
    db: Session = Depends(get_db)
):

    email = str(data.email).lower().strip()

    user = db.query(User).filter(
        User.email == email,
        User.role.in_(["hr", "admin", "superadmin"]),
        User.is_active == True
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired OTP."
        )

    is_valid = verify_otp(
        db=db,
        identifier=email,
        otp=data.otp,
        purpose="password_reset"
    )

    if not is_valid:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired OTP."
        )

    otp_record = db.query(OTPVerification).filter(
        OTPVerification.identifier == email,
        OTPVerification.purpose == "password_reset",
        OTPVerification.is_verified == True
    ).order_by(OTPVerification.id.desc()).first()

    if not otp_record:
        raise HTTPException(
            status_code=401,
            detail="OTP verification failed."
        )

    reset_token = create_password_reset_token(
        user_id=user.id,
        otp_record_id=otp_record.id
    )

    return {
        "message": "OTP verified successfully.",
        "reset_token": reset_token
    }


# 7. CONFIRM NEW PASSWORD
@router.post("/password-reset/reset")
def confirm_password_reset(
    data: PasswordResetConfirmRequest,
    db: Session = Depends(get_db)
):

    try:
        payload = decode_password_reset_token(
            data.reset_token
        )

        user_id = int(payload["sub"])
        otp_record_id = int(payload["otp_record_id"])

    except (
        jwt.InvalidTokenError,
        ValueError,
        KeyError,
        TypeError
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired reset token."
        )

    user = db.query(User).filter(
        User.id == user_id,
        User.role.in_(["hr", "admin", "superadmin"]),
        User.is_active == True
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired reset token."
        )

    otp_record = db.query(OTPVerification).filter(
        OTPVerification.id == otp_record_id,
        OTPVerification.identifier == user.email,
        OTPVerification.purpose == "password_reset",
        OTPVerification.is_verified == True
    ).first()

    if not otp_record or datetime.utcnow() >= otp_record.expires_at:
        raise HTTPException(
            status_code=401,
            detail="Reset session expired. Please request a new OTP."
        )

    user.password_hash = hash_password(data.new_password)

    # Consume OTP record so the reset token cannot be reused
    db.delete(otp_record)

    db.commit()

    return {
        "message": "Password reset successfully. Please login with your new password."
    }

# 5. GET CURRENT USER PROFILE
@router.get(
    "/me",
    response_model=UserResponse
)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):

    return current_user