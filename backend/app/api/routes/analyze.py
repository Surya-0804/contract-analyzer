from __future__ import annotations

import asyncio
import json
from typing import Any

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

from app.core.llm import LLMProviderError, LLMResponseError
from app.core.rate_limit import rate_limit
from app.core.settings import get_settings
from app.nodes.agent_controller import run_agent_controller
from app.nodes.ingestion import IngestionNode
from app.state import SESSION_STORE, ContractState

router = APIRouter()
UPLOAD_READ_CHUNK_SIZE = 1024 * 1024
STREAM_KEEPALIVE_SECONDS = 15.0


async def _read_bounded_upload(file: UploadFile, max_bytes: int) -> bytes:
    """Read an uploaded file in chunks and reject payloads exceeding ``max_bytes``."""
    chunks: list[bytes] = []
    total_bytes = 0
    while True:
        chunk = await file.read(UPLOAD_READ_CHUNK_SIZE)
        if not chunk:
            break
        total_bytes += len(chunk)
        if total_bytes > max_bytes:
            raise HTTPException(
                status_code=400,
                detail=f"File exceeds maximum allowed size of {max_bytes} bytes.",
            )
        chunks.append(chunk)
    return b"".join(chunks)


async def _prepare_initial_state(file: UploadFile) -> tuple[ContractState, Any]:
    filename = (file.filename or "").strip()
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    settings = get_settings()
    file_bytes = await _read_bounded_upload(file, settings.max_upload_bytes)
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")

    ingestion_node = IngestionNode(max_bytes=settings.max_upload_bytes)
    try:
        raw_text, document_metadata = ingestion_node.ingest_with_metadata(file_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    state: ContractState = {
        "file_bytes": file_bytes,
        "raw_pdf_text": raw_text,
        "document_metadata": document_metadata,
        "goal": "analyze contract",
        "plan": [],
        "step_logs": [],
        "retry_counts": {},
        "clauses": [],
        "contradictions": [],
        "final_report": "",
    }
    return state, settings


def _finalize_analysis(state: ContractState, settings: Any) -> dict[str, Any]:
    session_id = SESSION_STORE.create(
        state["raw_pdf_text"],
        clauses=state["clauses"],
        ttl_seconds=settings.session_ttl_seconds,
        max_entries=settings.session_max_entries,
    )
    return {
        "clauses": state["clauses"],
        "contradictions": state["contradictions"],
        "final_report": state["final_report"],
        "total": len(state["clauses"]),
        "session_id": session_id,
    }


def _sse_frame(payload: dict[str, Any]) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=True)}\n\n"


@router.post(
    "/analyze",
    dependencies=[Depends(rate_limit("analyze", "rate_limit_analyze_requests"))],
)
async def analyze_contract(file: UploadFile = File(...)):
    state, settings = await _prepare_initial_state(file)

    try:
        state = await run_agent_controller(state)
    except LLMResponseError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except LLMProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

    return _finalize_analysis(state, settings)


@router.post(
    "/analyze/stream",
    dependencies=[Depends(rate_limit("analyze", "rate_limit_analyze_requests"))],
)
async def analyze_contract_stream(file: UploadFile = File(...)):
    state, settings = await _prepare_initial_state(file)

    async def event_stream():
        queue: asyncio.Queue[dict[str, Any] | None] = asyncio.Queue()

        async def on_event(event: dict[str, Any]) -> None:
            await queue.put(event)

        async def worker() -> None:
            try:
                final_state = await run_agent_controller(state, on_event=on_event)
                await queue.put(
                    {"event": "result", "data": _finalize_analysis(final_state, settings)}
                )
            except LLMResponseError as exc:
                await queue.put({"event": "error", "status_code": 502, "detail": str(exc)})
            except LLMProviderError as exc:
                await queue.put(
                    {"event": "error", "status_code": exc.status_code, "detail": str(exc)}
                )
            except Exception:
                await queue.put(
                    {
                        "event": "error",
                        "status_code": 500,
                        "detail": "Unexpected analysis failure.",
                    }
                )
            finally:
                await queue.put(None)

        task = asyncio.create_task(worker())
        yield _sse_frame(
            {
                "event": "step",
                "step": "ingest",
                "status": "completed",
                "detail": (
                    f"Extracted {state.get('document_metadata', {}).get('page_count', 0)} pages."
                ),
            }
        )
        try:
            while True:
                try:
                    item = await asyncio.wait_for(queue.get(), timeout=STREAM_KEEPALIVE_SECONDS)
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
                    continue
                if item is None:
                    break
                yield _sse_frame(item)
        finally:
            if not task.done():
                task.cancel()

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
