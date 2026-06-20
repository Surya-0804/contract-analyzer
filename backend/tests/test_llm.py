from __future__ import annotations

from app.core.llm import parse_model_json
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
