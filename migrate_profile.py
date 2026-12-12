
from sqlalchemy import inspect, text
from database.connection import engine

new_columns = {
    "location": "VARCHAR(255)",
    "college": "VARCHAR(255)",
    "graduation_year": "VARCHAR(4)",
    "experience_level": "VARCHAR(100)"
}

inspector = inspect(engine)

if "candidate_profiles" not in inspector.get_table_names():
    raise RuntimeError("candidate_profiles table not found")

existing_columns = {
    column["name"]
    for column in inspector.get_columns("candidate_profiles")
}

with engine.begin() as connection:
    for column_name, column_type in new_columns.items():
        if column_name not in existing_columns:
            connection.execute(
                text(
                    f"ALTER TABLE candidate_profiles "
                    f"ADD COLUMN {column_name} {column_type}"
                )
            )
            print(f"Added column: {column_name}")
        else:
            print(f"Already exists: {column_name}")

print("Profile database migration completed!")
