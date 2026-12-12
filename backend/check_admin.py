
from getpass import getpass

from database.connection import SessionLocal
from database.models import User
from services.security import verify_password

db = SessionLocal()

try:
    email = input("Enter Super Admin email: ").strip().lower()
    password = getpass("Enter Super Admin password: ")

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user:
        print("RESULT: Email not found.")
    else:
        print("Account found:", True)
        print("Role:", user.role)
        print("Active:", user.is_active)

        if verify_password(password, user.password_hash):
            print("PASSWORD MATCH: True")
        else:
            print("PASSWORD MATCH: False")

finally:
    db.close()
