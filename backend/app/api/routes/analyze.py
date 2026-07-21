import uuid

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.llm import LLMProviderError, LLMResponseError
from app.nodes.agent_controller import run_agent_controller
from app.nodes.ingestion import IngestionNode
from app.state import SESSION_STORE, ContractState

router = APIRouter()
ingestion_node = IngestionNode()


@router.post("/analyze")
async def analyze_contract(file: UploadFile = File(...)):
    # Validate file type before reading the upload body into memory.
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    file_bytes = await file.read()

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

    session_id = str(uuid.uuid4())
    SESSION_STORE[session_id] = state["raw_pdf_text"]

    return {
        "clauses": state["clauses"],
        "contradictions": state["contradictions"],
        "final_report": state["final_report"],
        "total": len(state["clauses"]),
        "session_id": session_id,
    }
