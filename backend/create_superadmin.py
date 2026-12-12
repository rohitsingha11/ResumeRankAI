
from getpass import getpass

from database.connection import SessionLocal
from database.models import User
from services.security import hash_password


def create_superadmin():
    db = SessionLocal()

    try:
        email = input("Super Admin Gmail: ").strip().lower()

        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            print("This email is already registered.")
            print("Please use a different email.")
            return

        full_name = input("Super Admin Full Name: ").strip()

        password = getpass("Create Password (minimum 12 characters): ")
        confirm_password = getpass("Confirm Password: ")

        if len(password) < 12:
            print("Password must be at least 12 characters.")
            return

        if password != confirm_password:
            print("Passwords do not match.")
            return

        admin = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(password),
            role="superadmin",
            is_active=True
        )

        db.add(admin)
        db.commit()

        print("Super Admin account created successfully!")

    except Exception as error:
        db.rollback()
        print("Error:", error)

    finally:
        db.close()


if __name__ == "__main__":
    create_superadmin()
