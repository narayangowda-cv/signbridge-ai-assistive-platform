import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env if present
env_path = Path(__file__).resolve().parent / ".env"
if env_path.exists():
    load_dotenv(env_path)
else:
    load_dotenv(Path(__file__).resolve().parent / ".env.example")

BASE_DIR = Path(__file__).resolve().parent.parent

# JWT & Auth
JWT_SECRET = os.getenv("JWT_SECRET", "fallback-insecure-secret-please-change-in-production")
if JWT_SECRET == "fallback-insecure-secret-please-change-in-production":
    print("WARNING: JWT_SECRET is unset or using fallback insecure secret! Set JWT_SECRET in production.")

JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))

# Database Config
DB_MODE = os.getenv("DB_MODE", "sqlite").lower()
SQLITE_DB_PATH = os.getenv("SQLITE_DB_PATH", str(BASE_DIR / "backend" / "data" / "signbridge.db"))

# AWS DynamoDB
AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
AWS_DYNAMODB_TABLE = os.getenv("AWS_DYNAMODB_TABLE", "")

# ML Config
CONFIDENCE_THRESHOLD = float(os.getenv("CONFIDENCE_THRESHOLD", "0.75"))
SUPPORTED_CLASSES = ["hello", "water", "food", "help", "yes", "no"]
MODEL_PATH = str(BASE_DIR / os.getenv("MODEL_PATH", "backend/models/gesture_model.pkl"))
METADATA_PATH = str(BASE_DIR / os.getenv("METADATA_PATH", "backend/models/model_metadata.json"))

# CORS
cors_env = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:3001,http://127.0.0.1:3001,http://127.0.0.1:3000")
CORS_ORIGINS = [origin.strip() for origin in cors_env.split(",")]
