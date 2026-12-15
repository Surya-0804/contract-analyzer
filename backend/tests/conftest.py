from __future__ import annotations

import pytest

from app.core import llm_cache
from app.core.rate_limit import RATE_LIMITER


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    RATE_LIMITER.clear()
    yield
    RATE_LIMITER.clear()


@pytest.fixture(autouse=True)
def isolate_llm_cache(tmp_path, monkeypatch):
    """Ensure tests use an isolated temp SQLite cache DB instead of the repo cache."""
    db_path = tmp_path / "llm_cache.sqlite3"
    cache = llm_cache.SQLiteLLMCache(db_path=db_path)
    monkeypatch.setattr(llm_cache, "get_llm_cache", lambda: cache)
    monkeypatch.setattr("app.core.llm.get_llm_cache", lambda: cache)
    return cache
