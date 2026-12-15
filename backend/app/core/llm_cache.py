from __future__ import annotations

import hashlib
import json
import os
import sqlite3
import tempfile
import threading
import time
from pathlib import Path
from typing import Any, Sequence, Type

from langchain_core.messages import BaseMessage
from pydantic import BaseModel

from app.core.logging_utils import get_logger
from app.core.settings import BACKEND_ROOT, get_settings

logger = get_logger(__name__)

_CACHE_INSTANCES: dict[tuple[Path, int], SQLiteLLMCache] = {}
_CACHE_INSTANCES_LOCK = threading.Lock()


def _resolve_db_path(raw_path: str | Path) -> Path:
    path = Path(raw_path)
    if not path.is_absolute():
        if os.environ.get("VERCEL"):
            path = Path(tempfile.gettempdir()) / path.name
        else:
            path = BACKEND_ROOT / path
    return path.resolve()


def _serialize_message(message: Any) -> dict[str, Any]:
    if isinstance(message, BaseMessage):
        return {"role": message.type, "content": message.content}
    if isinstance(message, dict):
        return {"role": message.get("role", ""), "content": message.get("content", "")}
    return {"role": type(message).__name__, "content": str(message)}


def extract_llm_settings_snapshot(llm: Any, settings: Any) -> dict[str, Any]:
    """Capture the model and generation settings that affect LLM outputs."""
    return {
        "model": (
            getattr(llm, "model_name", None)
            or getattr(llm, "model", None)
            or getattr(settings, "openrouter_model", "")
        ),
        "base_url": (
            getattr(llm, "openai_api_base", None) or getattr(settings, "openai_api_base", "") or ""
        ),
        "temperature": getattr(llm, "temperature", 0.0),
        "max_tokens": getattr(llm, "max_tokens", getattr(settings, "llm_max_tokens", None)),
        "reasoning_effort": getattr(
            llm,
            "reasoning_effort",
            getattr(settings, "llm_reasoning_effort", "") or None,
        ),
        "model_kwargs": getattr(llm, "model_kwargs", None) or {},
    }


def build_cache_key(
    messages: Sequence[Any],
    output_model: Type[BaseModel],
    settings_snapshot: dict[str, Any],
) -> str:
    """Compute a deterministic SHA-256 key from formatted messages, schema, and settings."""
    payload = {
        "messages": [_serialize_message(msg) for msg in messages],
        "output_model": f"{output_model.__module__}.{output_model.__qualname__}",
        "output_schema": output_model.model_json_schema(),
        "settings": settings_snapshot,
    }
    encoded = json.dumps(payload, sort_keys=True, ensure_ascii=True, default=str).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


class SQLiteLLMCache:
    """Thread-safe SQLite response cache for structured LLM calls."""

    def __init__(self, db_path: str | Path, ttl_seconds: int = 0) -> None:
        self.db_path = _resolve_db_path(db_path)
        self.ttl_seconds = max(0, int(ttl_seconds))
        self._lock = threading.Lock()
        self._initialized = False

    def _connect(self) -> sqlite3.Connection:
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(self.db_path, timeout=5.0, check_same_thread=False)
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA synchronous=NORMAL")
        conn.execute("PRAGMA busy_timeout=5000")
        return conn

    def _ensure_schema(self, conn: sqlite3.Connection) -> None:
        if self._initialized:
            return
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS llm_cache (
                cache_key TEXT PRIMARY KEY,
                model TEXT NOT NULL,
                output_model TEXT NOT NULL,
                parsed_json TEXT NOT NULL,
                metadata_json TEXT NOT NULL,
                created_at REAL NOT NULL,
                hits INTEGER NOT NULL DEFAULT 0
            )
            """
        )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_llm_cache_created_at ON llm_cache(created_at)")
        self._initialized = True

    def get(self, cache_key: str) -> tuple[str, dict[str, Any]] | None:
        now = time.time()
        with self._lock:
            with self._connect() as conn:
                self._ensure_schema(conn)
                row = conn.execute(
                    "SELECT parsed_json, metadata_json, created_at "
                    "FROM llm_cache WHERE cache_key = ?",
                    (cache_key,),
                ).fetchone()
                if row is None:
                    return None

                parsed_json, metadata_json, created_at = row
                if self.ttl_seconds > 0 and (now - float(created_at)) > self.ttl_seconds:
                    conn.execute("DELETE FROM llm_cache WHERE cache_key = ?", (cache_key,))
                    return None

                conn.execute(
                    "UPDATE llm_cache SET hits = hits + 1 WHERE cache_key = ?",
                    (cache_key,),
                )
        metadata = json.loads(metadata_json)
        if not isinstance(metadata, dict):
            metadata = {}
        return parsed_json, metadata

    def set(
        self,
        cache_key: str,
        *,
        model: str,
        output_model: str,
        parsed_json: str,
        metadata: dict[str, Any],
    ) -> None:
        now = time.time()
        metadata_json = json.dumps(metadata, ensure_ascii=True, default=str)
        with self._lock:
            with self._connect() as conn:
                self._ensure_schema(conn)
                conn.execute(
                    """
                    INSERT OR REPLACE INTO llm_cache (
                        cache_key, model, output_model, parsed_json, metadata_json,
                        created_at, hits
                    )
                    VALUES (?, ?, ?, ?, ?, ?, 0)
                    """,
                    (cache_key, model, output_model, parsed_json, metadata_json, now),
                )

    def clear(self) -> int:
        with self._lock:
            with self._connect() as conn:
                self._ensure_schema(conn)
                cursor = conn.execute("DELETE FROM llm_cache")
                return cursor.rowcount

    def stats(self) -> dict[str, int]:
        with self._lock:
            with self._connect() as conn:
                self._ensure_schema(conn)
                row = conn.execute(
                    "SELECT COUNT(*), COALESCE(SUM(hits), 0) FROM llm_cache"
                ).fetchone()
                return {
                    "entries": int(row[0] or 0),
                    "hits": int(row[1] or 0),
                }


def get_llm_cache() -> SQLiteLLMCache | None:
    """Return the configured SQLite LLM cache, or ``None`` when disabled."""
    settings = get_settings()
    if not getattr(settings, "llm_cache_enabled", True):
        return None

    db_path = _resolve_db_path(getattr(settings, "llm_cache_db_path", ".cache/llm_cache.sqlite3"))
    ttl_seconds = max(0, int(getattr(settings, "llm_cache_ttl_seconds", 0)))
    key = (db_path, ttl_seconds)
    with _CACHE_INSTANCES_LOCK:
        cache = _CACHE_INSTANCES.get(key)
        if cache is None:
            cache = SQLiteLLMCache(db_path=db_path, ttl_seconds=ttl_seconds)
            _CACHE_INSTANCES[key] = cache
        return cache
