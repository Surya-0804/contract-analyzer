from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.llm import LLMProviderError, LLMResponseError
from app.core.settings import get_settings
from app.nodes.agent_controller import run_agent_controller
from app.nodes.ingestion import IngestionNode
from app.state import SESSION_STORE, ContractState

router = APIRouter()
UPLOAD_READ_CHUNK_SIZE = 1024 * 1024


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


@router.post("/analyze")
async def analyze_contract(file: UploadFile = File(...)):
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

    try:
        state = await run_agent_controller(state)
    except LLMResponseError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except LLMProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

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
