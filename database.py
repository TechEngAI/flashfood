from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
import os
import urllib.parse
from dotenv import load_dotenv

load_dotenv(".env.local")

# Retrieve discrete database connection parameters
db_user = os.getenv("DB_USER", "postgres")
db_pass = os.getenv("DB_PASS", "Alfaawwal@09")
db_host = os.getenv("DB_HOST", "localhost")
db_port = os.getenv("DB_PORT", "5432")
db_name = os.getenv("DB_NAME", "flashfood")

# Encode password properly using quote_plus to handle special characters (like @)
encoded_password = urllib.parse.quote_plus(db_pass)

# Explicitly define driver for Python 3.14 compatibility
DATABASE_URL = f"postgresql+psycopg2://{db_user}:{encoded_password}@{db_host}:{db_port}/{db_name}"

# Masked output for debugging
masked_url = f"postgresql+psycopg2://{db_user}:***@{db_host}:{db_port}/{db_name}"
print(f"Connecting to database: {masked_url}")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
