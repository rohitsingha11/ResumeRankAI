
from pydantic import BaseModel, EmailStr, Field


# Candidate Registration
class RegisterRequest(BaseModel):

    full_name: str = Field(
        min_length=2,
        max_length=150
    )

    email: EmailStr

    phone: str | None = Field(
        default=None,
        max_length=20
    )

    password: str = Field(
        min_length=12,
        max_length=128
    )


# User Login
class LoginRequest(BaseModel):

    email: EmailStr

    password: str = Field(
        min_length=1,
        max_length=128
    )


# Login Token Response
class TokenResponse(BaseModel):

    access_token: str

    token_type: str = "bearer"



# User Profile Response
class UserResponse(BaseModel):

    id: int

    full_name: str

    email: EmailStr

    role: str

    is_active: bool

    model_config = {
        "from_attributes": True
    }


# Request OTP Login
class OTPRequest(BaseModel):

    identifier: str = Field(
        min_length=5,
        max_length=255
    )


# Verify OTP Login
class OTPVerifyRequest(BaseModel):

    identifier: str = Field(
        min_length=5,
        max_length=255
    )

    otp: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^[0-9]{6}$"
    )
# Password Reset - Request OTP
class PasswordResetRequest(BaseModel):

    email: EmailStr


# Password Reset - Verify OTP
class PasswordResetVerifyRequest(BaseModel):

    email: EmailStr

    otp: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^[0-9]{6}$"
    )


# Password Reset - Set New Password
class PasswordResetConfirmRequest(BaseModel):

    reset_token: str

    new_password: str = Field(
        min_length=12,
        max_length=128
    )