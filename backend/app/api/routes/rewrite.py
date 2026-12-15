from fastapi import APIRouter, Depends, HTTPException
from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field

from app.core.llm import LLMProviderError, LLMResponseError, get_llm, invoke_json_llm
from app.core.rate_limit import rate_limit
from app.prompts.rewrite import REWRITE_SYSTEM_PROMPT, REWRITE_USER_PROMPT
from app.schemas.rewrite import RewriteResponse

router = APIRouter()


class RewriteRequest(BaseModel):
    clause_text: str = Field(min_length=1, max_length=10_000)
    risk_reasoning: str = Field(min_length=1, max_length=4_000)


REWRITE_PROMPT = ChatPromptTemplate.from_messages(
    [("system", REWRITE_SYSTEM_PROMPT), ("user", REWRITE_USER_PROMPT)]
)


@router.post(
    "/rewrite",
    dependencies=[Depends(rate_limit("rewrite", "rate_limit_rewrite_requests"))],
)
async def rewrite_clause(request: RewriteRequest):
    llm = get_llm(temperature=0)

    try:
        result, llm_metadata = await invoke_json_llm(
            llm,
            REWRITE_PROMPT,
            {"clause_text": request.clause_text, "risk_reasoning": request.risk_reasoning},
            RewriteResponse,
        )
        result = result or RewriteResponse(rewritten_text="", explanation="")
    except LLMResponseError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except LLMProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

    return {"rewritten_text": result.rewritten_text, "explanation": result.explanation}
