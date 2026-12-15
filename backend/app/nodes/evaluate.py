from __future__ import annotations

import json

from langchain_core.prompts import ChatPromptTemplate

from app.core.llm import get_llm, invoke_json_llm
from app.core.logging_utils import get_logger
from app.core.settings import get_settings
from app.prompts.evaluate import EVALUATE_PROMPT_MESSAGES
from app.schemas.evaluate import EvaluatedClause, EvaluateOutput
from app.state import Clause, ContractState
from app.utils.knowledge_base import BASELINES

logger = get_logger(__name__)

EVALUATE_PROMPT = ChatPromptTemplate.from_messages(EVALUATE_PROMPT_MESSAGES)


def _serialize_clauses(clauses: list[Clause]) -> str:
    payload = [
        {
            "clause_id": clause["clause_id"],
            "heading": clause["heading"],
            "raw_text": clause["raw_text"],
        }
        for clause in clauses
    ]
    return json.dumps(payload, ensure_ascii=True)


def _serialize_baselines() -> str:
    return json.dumps(BASELINES, ensure_ascii=True, indent=2)


def _merge_usage_metadata(aggregated: dict[str, int | str], batch_meta: dict) -> None:
    for token_key in ("usage_input_tokens", "usage_output_tokens", "usage_total_tokens"):
        value = batch_meta.get(token_key)
        if value is not None:
            aggregated[token_key] = int(aggregated.get(token_key, 0)) + int(value)
    for key, value in batch_meta.items():
        if key not in {"usage_input_tokens", "usage_output_tokens", "usage_total_tokens"}:
            aggregated[key] = value


async def evaluate_node(state: ContractState) -> ContractState:
    clauses = state.get("clauses", [])
    if not clauses:
        logger.info("evaluate_node: no clauses to evaluate")
        return {
            **state,
            "llm_metadata": {**state.get("llm_metadata", {}), "evaluate": {"clause_count": 0}},
        }

    # Validate required fields before making any LLM calls.
    for clause in clauses:
        _ = (clause["clause_id"], clause["heading"], clause["raw_text"])

    settings = get_settings()
    batch_size = max(1, int(getattr(settings, "evaluate_batch_size", 12)))
    batches = [clauses[i : i + batch_size] for i in range(0, len(clauses), batch_size)]

    logger.info("evaluate_node: evaluating clauses=%s batches=%s", len(clauses), len(batches))
    llm = get_llm(temperature=0)
    baselines_json = _serialize_baselines()
    evaluations: dict[int, EvaluatedClause] = {}
    llm_metadata: dict = {}

    for batch in batches:
        result, batch_meta = await invoke_json_llm(
            llm,
            EVALUATE_PROMPT,
            {
                "baselines": baselines_json,
                "clauses_json": _serialize_clauses(batch),
            },
            EvaluateOutput,
        )
        result = result or EvaluateOutput(clauses=[])
        _merge_usage_metadata(llm_metadata, batch_meta)
        for item in result.clauses:
            evaluations[item.clause_id] = item
    enriched_clauses: list[Clause] = []
    fallback_count = 0

    for clause in clauses:
        evaluated = evaluations.get(clause["clause_id"])
        enriched: Clause = dict(clause)
        if evaluated is not None:
            enriched["clause_type"] = evaluated.clause_type
            enriched["risk_score"] = evaluated.risk_score
            enriched["risk_reasoning"] = evaluated.risk_reasoning
        else:
            fallback_count += 1
            enriched["clause_type"] = "Other"
            enriched["risk_score"] = 1
            enriched["risk_reasoning"] = "No evaluation returned for this clause."
        enriched_clauses.append(enriched)

    other_count = sum(1 for clause in enriched_clauses if clause.get("clause_type") == "Other")
    low_confidence = fallback_count > 0 or (
        len(enriched_clauses) > 0 and other_count == len(enriched_clauses)
    )

    logger.info(
        "evaluate_node: completed clauses=%s total_tokens=%s low_confidence=%s",
        len(enriched_clauses),
        llm_metadata.get("usage_total_tokens", "unknown"),
        low_confidence,
    )
    return {
        **state,
        "clauses": enriched_clauses,
        "llm_metadata": {
            **state.get("llm_metadata", {}),
            "evaluate": {
                "clause_count": len(enriched_clauses),
                "fallback_count": fallback_count,
                "other_count": other_count,
                "low_confidence": low_confidence,
                **llm_metadata,
            },
        },
    }
