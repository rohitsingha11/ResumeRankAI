
import secrets
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from database.models import OTPVerification
from services.security import hash_password, verify_password


OTP_LENGTH = 6
OTP_EXPIRY_MINUTES = 5
MAX_OTP_ATTEMPTS = 5


# Generate a secure 6-digit OTP
def generate_otp() -> str:
    return f"{secrets.randbelow(1000000):06d}"


# Generate and save OTP in database
def create_otp(
    db: Session,
    identifier: str,
    purpose: str
) -> str:

    identifier = identifier.strip().lower()

    # Remove previous OTP for this identifier and purpose
    db.query(OTPVerification).filter(
        OTPVerification.identifier == identifier,
        OTPVerification.purpose == purpose
    ).delete()

    otp = generate_otp()

    otp_record = OTPVerification(
        identifier=identifier,
        otp_hash=hash_password(otp),
        purpose=purpose,
        expires_at=datetime.utcnow() + timedelta(
            minutes=OTP_EXPIRY_MINUTES
        ),
        attempts=0,
        is_verified=False
    )

    db.add(otp_record)
    db.commit()

    # Return OTP internally for delivery service
    return otp


# Verify OTP
def verify_otp(
    db: Session,
    identifier: str,
    otp: str,
    purpose: str
) -> bool:

    identifier = identifier.strip().lower()

    record = db.query(OTPVerification).filter(
        OTPVerification.identifier == identifier,
        OTPVerification.purpose == purpose,
        OTPVerification.is_verified == False
    ).order_by(
        OTPVerification.id.desc()
    ).first()

    if not record:
        return False

    if datetime.utcnow() >= record.expires_at:
        db.delete(record)
        db.commit()
        return False

    if record.attempts >= MAX_OTP_ATTEMPTS:
        return False

    record.attempts += 1

    if not verify_password(otp, record.otp_hash):
        db.commit()
        return False

    record.is_verified = True
    db.commit()

    return True
