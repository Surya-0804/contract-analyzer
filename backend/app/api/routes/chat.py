from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field

from app.core.llm import LLMProviderError, LLMResponseError, get_llm, invoke_json_llm
from app.core.rate_limit import rate_limit
from app.core.settings import get_settings
from app.prompts.chat import CHAT_SYSTEM_PROMPT, CHAT_USER_PROMPT
from app.schemas.chat import ChatResponse
from app.state import SESSION_STORE

router = APIRouter()


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=128)
    question: str = Field(min_length=1, max_length=2000)
    history: list[ChatTurn] | None = None


CHAT_PROMPT = ChatPromptTemplate.from_messages(
    [("system", CHAT_SYSTEM_PROMPT), ("user", CHAT_USER_PROMPT)]
)


def _format_history(history: list[dict[str, str]], max_turns: int) -> str:
    recent = history[-(max_turns * 2) :] if max_turns > 0 else []
    if not recent:
        return "None"
    return "\n".join(f"{item['role'].capitalize()}: {item['content']}" for item in recent)


def _bound_contract_text(text: str, max_chars: int) -> str:
    if len(text) <= max_chars:
        return text
    return f"{text[:max_chars]}\n\n[Contract text truncated to fit model context]"


@router.post("/chat", dependencies=[Depends(rate_limit("chat", "rate_limit_chat_requests"))])
async def chat_with_contract(request: ChatRequest):
    session = SESSION_STORE.get(request.session_id)
    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Session not found or expired. Please re-analyze the contract.",
        )

    question = request.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    settings = get_settings()
    history_items = (
        [{"role": turn.role, "content": turn.content} for turn in request.history]
        if request.history is not None
        else session.history
    )
    contract_text = _bound_contract_text(session.raw_pdf_text, settings.chat_max_context_chars)
    history_text = _format_history(history_items, settings.chat_max_history_turns)

    llm = get_llm(temperature=0)

    try:
        result, _ = await invoke_json_llm(
            llm,
            CHAT_PROMPT,
            {
                "contract_text": contract_text,
                "history_text": history_text,
                "question": question,
            },
            ChatResponse,
        )
        result = result or ChatResponse(answer="")
    except LLMResponseError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except LLMProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

    session.history.append({"role": "user", "content": question})
    session.history.append({"role": "assistant", "content": result.answer})
    max_messages = max(2, settings.chat_max_history_turns * 2)
    if len(session.history) > max_messages:
        session.history = session.history[-max_messages:]

    return {"answer": result.answer}
