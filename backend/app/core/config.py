from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List, Union

class Settings(BaseSettings):
    # Core Settings
    APP_NAME: str = "BillProd AI"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "DEVELOPMENT"  # DEVELOPMENT, PRODUCTION
    DEBUG: bool = True
    
    # Database
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/billmind"
    
    # Security
    SECRET_KEY: str = "change-this-secret-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    ADMIN_SECRET: str = "change-this-admin-secret-key"
    
    # AI
    GEMINI_API_KEY: str = ""
    
    # CORS
    CORS_ORIGINS: Union[str, List[str]] = ["http://localhost:5173", "http://localhost:3000"]
    # SMTP Configuration for Email Verification
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_PORT: int = 587
    FROM_EMAIL: str = ""
    FRONTEND_URL: str = "http://localhost:3000"
    SCAN_MODLE: str = "gemini-3.1-flash-lite-preview"
    CHAT_MODLE: str = "gemini-3.1-flash-lite-preview"
    CHAT_HISTORY_WINDOW: int = 15
    CHAT_MAX_TOOL_ROUNDS: int = 4
    TOKEN_TO_CREDIT_RATIO: int = 3000
    
    class Config:
        env_file = ".env"
        case_sensitive = True

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.upper() == "PRODUCTION"

    def get_cors_origins(self) -> List[str]:
        if isinstance(self.CORS_ORIGINS, str):
            return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]
        return self.CORS_ORIGINS

@lru_cache()
def get_settings():
    return Settings()

settings = get_settings()
