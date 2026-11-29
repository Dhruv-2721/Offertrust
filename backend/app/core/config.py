import os
import tempfile
from pydantic import BaseModel

is_serverless = bool(os.getenv("VERCEL") or os.getenv("AWS_LAMBDA_FUNCTION_NAME"))
default_db = "sqlite:////tmp/offertrust.db" if is_serverless else "sqlite:///./offertrust.db"
default_upload = "/tmp/uploads" if is_serverless else os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")

class Settings(BaseModel):
    PROJECT_NAME: str = "OfferTrust"
    VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "offertrust_super_secret_jwt_key_2026_x89a")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 24 hours
    DATABASE_URL: str = os.getenv("DATABASE_URL", default_db)
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", default_upload)

settings = Settings()
try:
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
except Exception:
    pass
