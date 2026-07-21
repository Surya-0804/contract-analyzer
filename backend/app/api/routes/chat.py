from fastapi import APIRouter, HTTPException
from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel

from app.core.llm import LLMProviderError, LLMResponseError, get_llm, invoke_json_llm
from app.prompts.chat import CHAT_SYSTEM_PROMPT, CHAT_USER_PROMPT
from app.schemas.chat import ChatResponse
from app.state import SESSION_STORE

router = APIRouter()


class ChatRequest(BaseModel):
    session_id: str
    question: str


CHAT_PROMPT = ChatPromptTemplate.from_messages(
    [("system", CHAT_SYSTEM_PROMPT), ("user", CHAT_USER_PROMPT)]
)


@router.post("/chat")
async def chat_with_contract(request: ChatRequest):
    if request.session_id not in SESSION_STORE:
        raise HTTPException(
            status_code=404, detail="Session not found or expired. Please re-analyze the contract."
        )

    contract_text = SESSION_STORE[request.session_id]
    llm = get_llm(temperature=0)

    try:
        result, llm_metadata = await invoke_json_llm(
            llm,
            CHAT_PROMPT,
            {"contract_text": contract_text, "question": request.question},
            ChatResponse,
        )
        result = result or ChatResponse(answer="")
    except LLMResponseError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except LLMProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

    return {"answer": result.answer}
