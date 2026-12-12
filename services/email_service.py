
import os
import smtplib
import logging

from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()



def send_otp_email(
    receiver_email: str,
    otp: str,
    purpose: str = "verification"
) -> bool:

    sender_email = os.getenv("SMTP_EMAIL")
    app_password = os.getenv("SMTP_APP_PASSWORD")

    if not sender_email or not app_password:
        raise ValueError(
            "Gmail SMTP credentials are not configured."
        )

    if purpose == "password_reset":
        subject = "ResumeRanker AI - Password Reset OTP"
        heading = "Password Reset"
        description = "Use this OTP to reset your password."
    else:
        subject = "ResumeRanker AI - Email Verification OTP"
        heading = "Email Verification"
        description = "Use this OTP to verify your email."

    message = EmailMessage()

    message["Subject"] = subject
    message["From"] = sender_email
    message["To"] = receiver_email

    message.set_content(
        f"""
Hello,

{heading}

{description}

Your OTP is: {otp}

This OTP is valid for 5 minutes.

Please do not share this OTP with anyone.

If you did not request this, you can ignore this email.

Regards,
ResumeRanker AI Team
"""
    )

    try:
        with smtplib.SMTP(
            "smtp.gmail.com", 587, timeout=20
        ) as server:

            server.starttls()
            server.login(sender_email, app_password)
            server.send_message(message)

        return True

    except (smtplib.SMTPException, OSError) as error:

        logging.exception(
            "Gmail SMTP sending failed: %s",
            type(error).__name__
        )

        raise RuntimeError(
            f"Email sending failed: {type(error).__name__}"
        ) from error
