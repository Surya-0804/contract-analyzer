from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


def _default_max_upload_bytes() -> int:
    # Vercel serverless functions cap request bodies at 4.5 MB.
    return 4_500_000 if os.environ.get("VERCEL") else 10 * 1024 * 1024


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    openai_api_key: str = Field(default="", alias="OPENAI_API_KEY")
    openai_api_base: str = Field(default="", alias="OPENAI_API_BASE")
    openrouter_model: str = Field(
        default="nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
        alias="OPENROUTER_MODEL",
    )
    openai_timeout_seconds: float = Field(default=90.0, alias="OPENAI_TIMEOUT_SECONDS")
    openai_max_retries: int = Field(default=0, alias="OPENAI_MAX_RETRIES")
    llm_warn_input_tokens: int = Field(default=8000, alias="LLM_WARN_INPUT_TOKENS")
    llm_max_tokens: int = Field(default=8192, alias="LLM_MAX_TOKENS")
    llm_reasoning_effort: str = Field(default="", alias="LLM_REASONING_EFFORT")
    llm_cache_enabled: bool = Field(default=True, alias="LLM_CACHE_ENABLED")
    llm_cache_db_path: str = Field(
        default=".cache/llm_cache.sqlite3",
        alias="LLM_CACHE_DB_PATH",
    )
    llm_cache_ttl_seconds: int = Field(default=0, alias="LLM_CACHE_TTL_SECONDS")
    segment_chunk_max_tokens: int = Field(
        default=2500,
        alias="SEGMENT_CHUNK_MAX_TOKENS",
    )
    segment_chunk_overlap_tokens: int = Field(
        default=150,
        alias="SEGMENT_CHUNK_OVERLAP_TOKENS",
    )
    segment_chunk_delay_seconds: float = Field(
        default=1.0,
        alias="SEGMENT_CHUNK_DELAY_SECONDS",
    )
    max_upload_bytes: int = Field(
        default_factory=_default_max_upload_bytes,
        alias="MAX_UPLOAD_BYTES",
    )
    rate_limit_enabled: bool = Field(default=True, alias="RATE_LIMIT_ENABLED")
    rate_limit_window_seconds: int = Field(default=60, alias="RATE_LIMIT_WINDOW_SECONDS")
    rate_limit_analyze_requests: int = Field(default=10, alias="RATE_LIMIT_ANALYZE_REQUESTS")
    rate_limit_rewrite_requests: int = Field(default=30, alias="RATE_LIMIT_REWRITE_REQUESTS")
    rate_limit_chat_requests: int = Field(default=40, alias="RATE_LIMIT_CHAT_REQUESTS")
    session_ttl_seconds: int = Field(default=3600, alias="SESSION_TTL_SECONDS")
    session_max_entries: int = Field(default=100, alias="SESSION_MAX_ENTRIES")
    chat_max_context_chars: int = Field(default=60_000, alias="CHAT_MAX_CONTEXT_CHARS")
    chat_max_history_turns: int = Field(default=8, alias="CHAT_MAX_HISTORY_TURNS")
    evaluate_batch_size: int = Field(default=12, alias="EVALUATE_BATCH_SIZE")
    cors_origins: str = Field(
        default="http://localhost:5173,http://localhost:3000",
        alias="CORS_ORIGINS",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
