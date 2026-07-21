from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv


ROOT_DIR = Path(__file__).resolve().parents[1]
load_dotenv(ROOT_DIR / ".env")
load_dotenv(ROOT_DIR.parent / ".env")


def _as_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    app_name: str = "CyberShield AI Lite API"
    api_prefix: str = "/api"
    app_env: str = os.getenv("APP_ENV", "development")
    database_path: str = str(ROOT_DIR / "database" / "cybershield.db")
    upload_dir: str = str(ROOT_DIR / "uploads")
    cors_origins_raw: str = os.getenv(
        "BACKEND_CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001",
    )
    tesseract_cmd: str | None = os.getenv("TESSERACT_CMD")
    local_transformer_model: str | None = os.getenv("LOCAL_TRANSFORMER_MODEL")
    app_secret_key: str = os.getenv("APP_SECRET_KEY", "cybershield-local-secret")
    access_token_ttl_minutes: int = int(os.getenv("ACCESS_TOKEN_TTL_MINUTES", "720"))

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins_raw.split(",") if origin.strip()]


settings = Settings()
