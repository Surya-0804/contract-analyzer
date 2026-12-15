from __future__ import annotations

from types import SimpleNamespace

import httpx
import pytest
from langchain_core.prompts import ChatPromptTemplate
from openai import BadRequestError

from app.core import llm as llm_module
from app.core.llm import estimate_tokens, invoke_json_llm, parse_model_json
from app.schemas.chat import ChatResponse
from app.schemas.evaluate import EvaluateOutput


def test_parse_model_json_uses_first_valid_json_value_when_trailing_data_exists():
    content = (
        '{"clauses":[{"clause_id":1,"clause_type":"Other","risk_score":1,'
        '"risk_reasoning":"Safe."}]} extra trailing text'
    )

    result = parse_model_json(content, EvaluateOutput)

    assert len(result.clauses) == 1
    assert result.clauses[0].clause_id == 1
    assert result.clauses[0].clause_type == "Other"


def test_parse_model_json_strips_think_blocks_and_leading_prose():
    content = (
        '<think>Reasoning about clauses</think>\nHere is the JSON:\n{"answer": "30 days notice."}'
    )

    result = parse_model_json(content, ChatResponse)

    assert result.answer == "30 days notice."


def test_estimate_tokens_falls_back_when_tiktoken_unavailable(monkeypatch):
    monkeypatch.setattr(llm_module, "get_token_encoding", lambda model=None: None)

    assert estimate_tokens("", "missing-model") == 0
    assert estimate_tokens("abcd" * 5, "missing-model") == 5


@pytest.mark.asyncio
async def test_invoke_json_llm_falls_back_when_provider_rejects_json_mode(monkeypatch):
    class JsonFailLLM:
        model_name = "openai/gpt-oss-120b"
        temperature = 0.0

        async def ainvoke(self, messages):
            request = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
            response = httpx.Response(400, request=request)
            raise BadRequestError(
                "Failed to validate JSON.",
                response=response,
                body={"error": {"code": "json_validate_failed", "message": "Failed"}},
            )

    class PlainTextLLM:
        async def ainvoke(self, messages):
            return SimpleNamespace(
                content='<think>ok</think>{"answer": "Fallback worked."}',
                usage_metadata={"input_tokens": 10, "output_tokens": 5, "total_tokens": 15},
                response_metadata={"finish_reason": "stop"},
            )

    monkeypatch.setattr(
        llm_module,
        "get_llm",
        lambda model=None, temperature=0.0, use_json_mode=True, **kw: PlainTextLLM(),
    )

    prompt = ChatPromptTemplate.from_messages([("user", "{question}")])
    result, metadata = await invoke_json_llm(
        JsonFailLLM(),
        prompt,
        {"question": "What is the term?"},
        ChatResponse,
    )

    assert result.answer == "Fallback worked."
    assert metadata["usage_total_tokens"] == 15


def test_get_llm_sets_max_tokens_and_low_reasoning_for_groq_gpt_oss(monkeypatch):
    settings = SimpleNamespace(
        openrouter_model="openai/gpt-oss-120b",
        openai_api_key="test-key",
        openai_api_base="https://api.groq.com/openai/v1",
        openai_timeout_seconds=90.0,
        openai_max_retries=2,
        llm_max_tokens=8192,
        llm_reasoning_effort="",
    )
    monkeypatch.setattr(llm_module, "get_settings", lambda: settings)

    llm = llm_module.get_llm()

    assert llm.max_tokens == 8192
    assert llm.reasoning_effort == "low"
    assert llm.model_kwargs["response_format"] == {"type": "json_object"}
