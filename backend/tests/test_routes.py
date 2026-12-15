from __future__ import annotations

from types import SimpleNamespace

import fitz
import pytest
from httpx import ASGITransport, AsyncClient

from app.api.routes import analyze as analyze_route
from app.api.routes import chat as chat_route
from app.api.routes import rewrite as rewrite_route
from app.core.llm import LLMProviderError, LLMResponseError
from app.core.rate_limit import RATE_LIMITER, SlidingWindowRateLimiter
from app.schemas.chat import ChatResponse
from app.schemas.rewrite import RewriteResponse
from app.state import SESSION_STORE, SessionStore
from main import app


def _make_pdf_bytes(text: str = "Notice period shall be 30 days.") -> bytes:
    doc = fitz.open()
    try:
        page = doc.new_page()
        page.insert_text((72, 72), text)
        return doc.tobytes()
    finally:
        doc.close()


@pytest.fixture(autouse=True)
def clear_sessions():
    SESSION_STORE.clear()
    yield
    SESSION_STORE.clear()


def test_session_store_evicts_lru_and_expired_entries(monkeypatch):
    clock = {"now": 100.0}
    monkeypatch.setattr("app.state.time.monotonic", lambda: clock["now"])

    store = SessionStore(max_entries=2, ttl_seconds=10)
    first = store.create("doc1")
    second = store.create("doc2")
    assert store.get(first) is not None  # Touch first so second becomes LRU.

    third = store.create("doc3")
    assert store.get(second) is None
    assert store.get(first) is not None
    assert store.get(third) is not None

    clock["now"] = 115.0
    assert store.get(first) is None
    assert len(store) == 0


@pytest.mark.asyncio
async def test_health_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        root_health = await client.get("/health")
        api_health = await client.get("/api/v1/health")

    assert root_health.status_code == 200
    assert root_health.json() == {"status": "ok"}
    assert api_health.status_code == 200
    assert api_health.json() == {"status": "ok"}


def test_sliding_window_rate_limiter_enforces_limit_and_window(monkeypatch):
    clock = {"now": 100.0}
    monkeypatch.setattr("app.core.rate_limit.time.monotonic", lambda: clock["now"])

    limiter = SlidingWindowRateLimiter()
    assert limiter.check("analyze:1.2.3.4", limit=2, window_seconds=60) == (True, 0)
    assert limiter.check("analyze:1.2.3.4", limit=2, window_seconds=60) == (True, 0)
    allowed, retry_after = limiter.check("analyze:1.2.3.4", limit=2, window_seconds=60)
    assert allowed is False
    assert retry_after == 60

    clock["now"] = 161.0
    assert limiter.check("analyze:1.2.3.4", limit=2, window_seconds=60) == (True, 0)


@pytest.mark.asyncio
async def test_chat_endpoint_returns_429_when_rate_limited(monkeypatch):
    RATE_LIMITER.clear()
    session_id = SESSION_STORE.create("Notice period is 30 days.")
    monkeypatch.setattr(
        "app.core.rate_limit.get_settings",
        lambda: SimpleNamespace(
            rate_limit_enabled=True,
            rate_limit_window_seconds=60,
            rate_limit_chat_requests=1,
        ),
    )
    monkeypatch.setattr(chat_route, "get_llm", lambda temperature=0: object())

    async def fake_invoke(llm, prompt, payload, output_model):
        return ChatResponse(answer="30 days."), {}

    monkeypatch.setattr(chat_route, "invoke_json_llm", fake_invoke)

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        first = await client.post(
            "/api/v1/chat",
            json={"session_id": session_id, "question": "First?"},
        )
        second = await client.post(
            "/api/v1/chat",
            json={"session_id": session_id, "question": "Second?"},
        )

    assert first.status_code == 200
    assert second.status_code == 429
    assert "Retry-After" in second.headers


@pytest.mark.asyncio
async def test_analyze_stream_emits_progress_and_final_result(monkeypatch):
    pdf_bytes = _make_pdf_bytes()

    async def fake_controller(state, *, on_event=None):
        if on_event is not None:
            await on_event({"event": "plan", "plan": ["segment", "report"]})
            await on_event(
                {"event": "step", "step": "segment", "status": "completed", "detail": "Done"}
            )
        return {
            **state,
            "clauses": [
                {
                    "clause_id": 1,
                    "heading": "Notice",
                    "raw_text": "30 days.",
                    "clause_type": "Notice_Period",
                    "risk_score": 2,
                    "risk_reasoning": "Standard.",
                }
            ],
            "contradictions": [],
            "final_report": "# Executive summary",
        }

    monkeypatch.setattr(analyze_route, "run_agent_controller", fake_controller)

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/api/v1/analyze/stream",
            files={"file": ("contract.pdf", pdf_bytes, "application/pdf")},
        )

    assert response.status_code == 200
    assert "text/event-stream" in response.headers["content-type"]
    body = response.text
    assert '"event": "step"' in body
    assert '"step": "ingest"' in body
    assert '"event": "result"' in body
    assert '"total": 1' in body


@pytest.mark.asyncio
async def test_analyze_rejects_non_pdf_empty_and_oversized_files(monkeypatch):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        non_pdf = await client.post(
            "/api/v1/analyze",
            files={"file": ("contract.txt", b"hello", "text/plain")},
        )
        assert non_pdf.status_code == 400

        empty_pdf = await client.post(
            "/api/v1/analyze",
            files={"file": ("contract.pdf", b"", "application/pdf")},
        )
        assert empty_pdf.status_code == 400

        monkeypatch.setattr(
            analyze_route,
            "get_settings",
            lambda: SimpleNamespace(
                max_upload_bytes=10,
                session_ttl_seconds=60,
                session_max_entries=10,
            ),
        )
        oversized = await client.post(
            "/api/v1/analyze",
            files={"file": ("contract.pdf", b"%PDF-1.4 oversized payload", "application/pdf")},
        )
        assert oversized.status_code == 400


@pytest.mark.asyncio
async def test_analyze_success_and_llm_error_mapping(monkeypatch):
    pdf_bytes = _make_pdf_bytes()

    async def fake_controller(state):
        return {
            **state,
            "clauses": [
                {
                    "clause_id": 1,
                    "heading": "Notice Period",
                    "raw_text": "Notice period shall be 30 days.",
                    "clause_type": "Notice_Period",
                    "risk_score": 2,
                    "risk_reasoning": "Within standard range.",
                }
            ],
            "contradictions": [],
            "final_report": "# Executive summary",
        }

    monkeypatch.setattr(analyze_route, "run_agent_controller", fake_controller)

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        ok_resp = await client.post(
            "/api/v1/analyze",
            files={"file": ("contract.pdf", pdf_bytes, "application/pdf")},
        )

    assert ok_resp.status_code == 200
    body = ok_resp.json()
    assert body["total"] == 1
    assert body["session_id"] in SESSION_STORE

    async def fail_json(state):
        raise LLMResponseError("bad json")

    monkeypatch.setattr(analyze_route, "run_agent_controller", fail_json)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        bad_json_resp = await client.post(
            "/api/v1/analyze",
            files={"file": ("contract.pdf", pdf_bytes, "application/pdf")},
        )
    assert bad_json_resp.status_code == 502

    async def rate_limited(state):
        raise LLMProviderError("rate limited", status_code=503)

    monkeypatch.setattr(analyze_route, "run_agent_controller", rate_limited)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        limited_resp = await client.post(
            "/api/v1/analyze",
            files={"file": ("contract.pdf", pdf_bytes, "application/pdf")},
        )
    assert limited_resp.status_code == 503


@pytest.mark.asyncio
async def test_chat_endpoint_validates_session_and_persists_history(monkeypatch):
    session_id = SESSION_STORE.create("Notice period is 30 days.")
    captured_payloads: list[dict] = []

    monkeypatch.setattr(chat_route, "get_llm", lambda temperature=0: object())

    async def fake_invoke(llm, prompt, payload, output_model):
        captured_payloads.append(payload)
        return ChatResponse(answer="The notice period is 30 days."), {}

    monkeypatch.setattr(chat_route, "invoke_json_llm", fake_invoke)

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        missing = await client.post(
            "/api/v1/chat",
            json={"session_id": "unknown", "question": "What is the notice period?"},
        )
        assert missing.status_code == 404

        blank = await client.post(
            "/api/v1/chat",
            json={"session_id": session_id, "question": "   "},
        )
        assert blank.status_code == 400

        first = await client.post(
            "/api/v1/chat",
            json={"session_id": session_id, "question": "What is the notice period?"},
        )
        second = await client.post(
            "/api/v1/chat",
            json={"session_id": session_id, "question": "Is it standard?"},
        )

    assert first.status_code == 200
    assert second.status_code == 200
    assert captured_payloads[0]["history_text"] == "None"
    assert "What is the notice period?" in captured_payloads[1]["history_text"]
    assert "The notice period is 30 days." in captured_payloads[1]["history_text"]


@pytest.mark.asyncio
async def test_rewrite_endpoint_validates_and_returns_rewrite(monkeypatch):
    monkeypatch.setattr(rewrite_route, "get_llm", lambda temperature=0: object())

    async def fake_invoke(llm, prompt, payload, output_model):
        return (
            RewriteResponse(
                rewritten_text="Liability is capped at 12 months of fees.",
                explanation="Caps unlimited liability.",
            ),
            {},
        )

    monkeypatch.setattr(rewrite_route, "invoke_json_llm", fake_invoke)

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        invalid = await client.post(
            "/api/v1/rewrite",
            json={"clause_text": "", "risk_reasoning": "Too risky"},
        )
        assert invalid.status_code == 422

        valid = await client.post(
            "/api/v1/rewrite",
            json={"clause_text": "Unlimited liability.", "risk_reasoning": "Uncapped risk."},
        )

    assert valid.status_code == 200
    assert valid.json() == {
        "rewritten_text": "Liability is capped at 12 months of fees.",
        "explanation": "Caps unlimited liability.",
    }
