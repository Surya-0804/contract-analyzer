from __future__ import annotations

import tempfile
from pathlib import Path
from types import SimpleNamespace

import pytest
from langchain_core.prompts import ChatPromptTemplate

from app.core import llm as llm_module
from app.core import llm_cache
from app.core.llm import invoke_json_llm
from app.core.llm_cache import SQLiteLLMCache, build_cache_key
from app.schemas.chat import ChatResponse
from app.schemas.rewrite import RewriteResponse


class CountingLLM:
    def __init__(
        self,
        *,
        model_name: str = "openai/gpt-oss-120b",
        temperature: float = 0.0,
        max_tokens: int = 8192,
        reasoning_effort: str = "low",
        answer_prefix: str = "Answer",
    ) -> None:
        self.model_name = model_name
        self.temperature = temperature
        self.max_tokens = max_tokens
        self.reasoning_effort = reasoning_effort
        self.model_kwargs = {"response_format": {"type": "json_object"}}
        self.answer_prefix = answer_prefix
        self.calls = 0

    async def ainvoke(self, messages):
        self.calls += 1
        user_text = messages[-1].content
        return SimpleNamespace(
            content=f'{{"answer": "{self.answer_prefix}: {user_text}"}}',
            usage_metadata={"input_tokens": 12, "output_tokens": 6, "total_tokens": 18},
            response_metadata={"finish_reason": "stop", "model_name": self.model_name},
        )


@pytest.mark.asyncio
async def test_invoke_json_llm_hits_sqlite_cache_on_rerun(isolate_llm_cache: SQLiteLLMCache):
    prompt = ChatPromptTemplate.from_messages([("system", "Legal bot"), ("user", "{question}")])
    llm = CountingLLM()

    first, first_meta = await invoke_json_llm(
        llm,
        prompt,
        {"question": "What is the notice period?"},
        ChatResponse,
    )
    second, second_meta = await invoke_json_llm(
        llm,
        prompt,
        {"question": "What is the notice period?"},
        ChatResponse,
    )

    assert llm.calls == 1
    assert first.answer == second.answer
    assert first_meta.get("cache_hit") is None
    assert second_meta["cache_hit"] is True
    assert second_meta["usage_total_tokens"] == 18
    assert isolate_llm_cache.stats() == {"entries": 1, "hits": 1}


@pytest.mark.asyncio
async def test_invoke_json_llm_cache_misses_when_prompt_or_settings_change():
    prompt = ChatPromptTemplate.from_messages([("user", "{question}")])
    llm_a = CountingLLM(model_name="openai/gpt-oss-120b", temperature=0.0, answer_prefix="A")
    llm_b = CountingLLM(model_name="openai/gpt-oss-120b", temperature=0.2, answer_prefix="B")
    llm_c = CountingLLM(model_name="qwen/qwen3.8-27b", temperature=0.0, answer_prefix="C")

    res_a, _ = await invoke_json_llm(llm_a, prompt, {"question": "Term?"}, ChatResponse)
    res_b, _ = await invoke_json_llm(llm_b, prompt, {"question": "Term?"}, ChatResponse)
    res_c, _ = await invoke_json_llm(llm_c, prompt, {"question": "Term?"}, ChatResponse)
    res_d, _ = await invoke_json_llm(llm_a, prompt, {"question": "Liability?"}, ChatResponse)

    assert llm_a.calls == 2
    assert llm_b.calls == 1
    assert llm_c.calls == 1
    assert res_a.answer == "A: Term?"
    assert res_b.answer == "B: Term?"
    assert res_c.answer == "C: Term?"
    assert res_d.answer == "A: Liability?"


def test_build_cache_key_changes_with_schema():
    messages = [{"role": "user", "content": "Hello"}]
    settings = {"model": "gpt-oss-120b", "temperature": 0.0}

    key_chat = build_cache_key(messages, ChatResponse, settings)
    key_rewrite = build_cache_key(messages, RewriteResponse, settings)

    assert key_chat != key_rewrite


def test_sqlite_cache_ttl_expiration_and_clear(tmp_path, monkeypatch):
    clock = {"now": 1000.0}
    monkeypatch.setattr(llm_cache.time, "time", lambda: clock["now"])

    cache = SQLiteLLMCache(db_path=tmp_path / "ttl.sqlite3", ttl_seconds=10)
    cache.set(
        "k1",
        model="m",
        output_model="ChatResponse",
        parsed_json='{"answer": "cached"}',
        metadata={"usage_total_tokens": 5},
    )

    assert cache.get("k1") == ('{"answer": "cached"}', {"usage_total_tokens": 5})

    clock["now"] = 1015.0
    assert cache.get("k1") is None
    assert cache.stats()["entries"] == 0

    cache.set(
        "k2",
        model="m",
        output_model="ChatResponse",
        parsed_json='{"answer": "keep"}',
        metadata={},
    )
    assert cache.clear() == 1
    assert cache.stats()["entries"] == 0


def test_resolve_db_path_uses_temp_dir_on_vercel(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    resolved = llm_cache._resolve_db_path(".cache/llm_cache.sqlite3")
    assert resolved == (Path(tempfile.gettempdir()) / "llm_cache.sqlite3").resolve()


@pytest.mark.asyncio
async def test_invoke_json_llm_skips_cache_when_disabled(monkeypatch):
    monkeypatch.setattr(llm_module, "get_llm_cache", lambda: None)
    prompt = ChatPromptTemplate.from_messages([("user", "{question}")])
    llm = CountingLLM()

    await invoke_json_llm(llm, prompt, {"question": "Notice?"}, ChatResponse)
    await invoke_json_llm(llm, prompt, {"question": "Notice?"}, ChatResponse)

    assert llm.calls == 2
