
from database.connection import Base, engine

# Import all models before creating tables
from database import models


def create_tables():
    Base.metadata.create_all(bind=engine)

    print("================================")
    print("ResumeRanker AI Database Ready!")
    print("All tables created successfully.")
    print("================================")


if __name__ == "__main__":
    create_tables()
