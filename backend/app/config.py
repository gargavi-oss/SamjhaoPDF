"""Settings, read from backend/.env (see .env.example)."""
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).parent.parent / ".env", extra="ignore"
    )

    database_url: str = "postgresql://chat:chat@localhost:5433/chatwithyou"

    llm_base_url: str = "https://generativelanguage.googleapis.com/v1beta/openai/"
    llm_api_key: str = ""
    chat_model: str = "gemini-3.5-flash-lite"
    backup_model: str = "gemma-4-26b-a4b-it"  # steps in when the first one is busy

    embed_provider: Literal["cloud", "local"] = "cloud"
    embed_base_url: str = ""  # empty: the same as llm_base_url and llm_api_key
    embed_api_key: str = ""
    embed_model: str = "gemini-embedding-001"
    embed_dim: int = 3072

    google_client_id: str = ""  # empty turns Google sign-in off
    cookie_secure: bool = False  # True when the site runs on https
    session_days: int = 30

    frontend_dir: str = ""  # the built frontend, if this server also has to serve it

    passage_size: int = 1200  # characters
    passage_overlap: int = 200
    whole_document_chars: int = 48_000  # PDFs up to this size are read whole, without a search
    top_k: int = 14  # passages found per search
    overview_passages: int = 60  # passages read for questions about a whole long PDF
    max_searches: int = 2  # searches per question before answering without the PDFs
    history_messages: int = 10  # earlier messages the teacher sees
    max_upload_mb: int = 20

    # What one user can do. All users share the AI's free limit.
    pdf_limit: int = 1000
    questions_per_day: int = 100


def load_settings() -> Settings:
    settings = Settings()
    if not settings.llm_api_key:
        raise SystemExit(
            "LLM_API_KEY is missing. Add your free Gemini key to backend/.env (see README.md)."
        )
    return settings
