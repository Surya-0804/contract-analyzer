# Repository Guidelines

Read this file before changing code. It is the working guide for contributors and coding agents in this repository.

## Repo Purpose

`contract-analyzer` is a full-stack contract review application (FastAPI backend + React/TypeScript frontend) for extracting, evaluating, and querying clauses from uploaded contract PDFs:

- FastAPI API for PDF analysis (`/api/v1/analyze`), clause rewriting (`/api/v1/rewrite`), and contract chat (`/api/v1/chat`)
- PDF ingestion and validation (`IngestionNode`)
- Lightweight controller (`agent_controller.py`) orchestrating `segment -> evaluate -> contradict -> report`
- Bounded TTL in-memory session storage (`SESSION_STORE`) for multi-turn contract Q&A
- React + Vite frontend with clause search/filtering, word-level redline diffs, markdown report export, and chat sidebar

The repository does not yet include persistent database storage or user accounts. Keep changes aligned with the current architecture unless the task explicitly expands it.

## Project Structure

Top-level layout:

- `backend/main.py`: FastAPI entrypoint, CORS setup, middleware, `/health` + `/api/v1/health`, and router mounting.
- `backend/app/api/routes/analyze.py`: `POST /api/v1/analyze` and SSE `POST /api/v1/analyze/stream` endpoints.
- `backend/app/api/routes/rewrite.py`: `POST /api/v1/rewrite` endpoint for auto-redlining.
- `backend/app/api/routes/chat.py`: `POST /api/v1/chat` endpoint for conversational QA.
- `backend/app/core/`: settings, logging, LLM helpers, SQLite LLM cache, and per-IP rate limiting (`llm.py`, `llm_cache.py`, `rate_limit.py`, `settings.py`, `logging_utils.py`).
- `backend/app/nodes/`: pipeline nodes (`ingestion.py`, `segment.py`, `evaluate.py`, `contradict.py`, `report.py`, `agent_controller.py`).
- `backend/app/prompts/`: prompt message definitions used by nodes and routes.
- `backend/app/schemas/`: Pydantic output schemas for structured LLM responses.
- `backend/app/state.py`: shared `ContractState`, `Clause`, and `SessionStore` (`SESSION_STORE`).
- `backend/app/utils/knowledge_base.py`: static legal policy baselines for `evaluate_node`.
- `backend/tests/`: pytest unit and FastAPI route tests.
- `backend/scripts/check_docs_updated.py`: docs policy helper.
- `frontend/`: React + TypeScript + Vite UI and `frontend/tests/` Node unit tests.
- `vercel.json`: multi-service Vercel configuration (`backend` FastAPI + `frontend` Vite).

## Runtime Flow

Current request flow:

1. Client uploads a PDF to `POST /api/v1/analyze`.
2. The route rejects non-PDF filenames, empty files, and uploads exceeding `MAX_UPLOAD_BYTES`.
3. `IngestionNode.ingest_with_metadata(...)` validates bytes, opens the PDF with PyMuPDF, extracts markdown-like text with `pymupdf4llm`, and returns document metadata.
4. The route builds a `ContractState` and invokes `run_agent_controller(state)`.
5. `segment_node(...)` chunks long documents (with offline fallback if `tiktoken` encodings are unavailable), calls the LLM for structured JSON, deduplicates clauses by normalized text, and stores token usage in `state["llm_metadata"]["segment"]`.
6. `evaluate_node(...)` evaluates clauses in batches against static `BASELINES`, `contradict_node(...)` checks cross-clause contradictions, and `report_node(...)` generates the Markdown summary report.
7. The API stores a TTL-bounded session in `SESSION_STORE` and returns clauses, contradictions, `final_report`, `total`, and `session_id`.
8. Follow-up requests can hit `/rewrite` to auto-redline risky clauses, or `/chat` to ask multi-turn questions using `session_id`.

## Development Commands

Run all commands from `backend/`.

- `uv sync`: install runtime dependencies.
- `uv sync --extra dev --no-install-project`: install development dependencies.
- `make run`: start the FastAPI dev server with reload on port `8000`.
- `make lint`: run `ruff check .`.
- `make format`: run `ruff format .`.
- `make test`: run `pytest tests/ -v`.

Preferred local loop:

```bash
cd backend
uv sync --extra dev --no-install-project
make lint
make test
make run
```

## Coding Conventions

Use Python 3.12 features already present in the repo, including `|` union types and `from __future__ import annotations` where useful.

Style expectations:

- 4-space indentation only. Do not introduce tabs.
- Keep lines within Ruff’s `100` character limit.
- Use `snake_case` for modules, functions, variables, and prompt constants.
- Use `PascalCase` for classes and Pydantic models.
- Keep route handlers thin; move parsing, validation, and model logic into `app/core/`, `app/nodes/`, or `app/schemas/`.
- Add short docstrings when behavior or failure mode is not obvious.

Tooling:

- Linting and import rules are managed by Ruff.
- Formatting is also handled by Ruff in this repo.

Before editing, note that some existing files contain inconsistent indentation or formatting. Normalize only what your change touches unless the task is explicitly a formatting sweep.

## LLM And Prompt Rules

The LLM layer is centralized in `backend/app/core/llm.py`.

- Use `get_llm(...)` rather than constructing `ChatOpenAI` directly.
- Structured JSON responses are expected by default through `model_kwargs={"response_format": {"type": "json_object"}}`.
- When parsing model output into a Pydantic schema, use the existing helpers such as `invoke_json_llm(...)`.
- Raise or propagate `LLMResponseError` for invalid JSON responses at the route boundary.

Segmentation-specific rules:

- `segment_node(...)` chunks large inputs using `tiktoken`.
- Clause deduplication is text-based and reassigns sequential `clause_id` values after deduplication.
- Preserve usage metadata aggregation if you change chunking or prompt invocation behavior.

When adding a new LLM-backed node, follow the same pattern:

1. Define a prompt in `app/prompts/`.
2. Define a strict output schema in `app/schemas/`.
3. Add a node in `app/nodes/`.
4. Log token and usage metadata.
5. Update docs in the same change.

## Testing Guidelines

The backend test stack is `pytest`, `pytest-asyncio`, and `httpx` under `backend/tests/` (covering controller, pipeline nodes, ingestion, JSON parsing, and FastAPI routes). Frontend unit tests live in `frontend/tests/` and run with `node --test tests/*.test.ts`.

Expected test coverage for new code:

- Route tests for `POST /api/v1/analyze`
- Unit tests for `IngestionNode`
- Unit tests for `chunk_text`, clause deduplication, and JSON parsing behavior
- Failure-path tests for invalid PDFs, oversized files, and malformed LLM output

Naming conventions:

- Test files: `test_*.py`
- Test functions: `test_<behavior>()`

Example:

```bash
cd backend
make test
```

If you add or change behavior without tests, explain why in the PR or task summary.

## Commit And PR Guidelines

Recent history uses short imperative commit subjects, for example:

- `Add analyze route for contract processing with PDF validation and ingestion`
- `Refactor code structure for improved readability and maintainability`

Follow that style:

- Start with a capitalized verb: `Add`, `Refactor`, `Fix`, `Update`.
- Keep the subject focused on one logical change.
- Avoid mixing refactors with feature work unless tightly coupled.

Pull requests should include:

- A concise description of the change
- Test and lint evidence
- Notes on API contract changes if response shapes changed
- Sample request or response snippets when modifying `/api/v1/analyze`

## Configuration And Secrets

Settings are loaded from `backend/.env` via `backend/app/core/settings.py`.

Relevant environment variables:

- `OPENAI_API_KEY`
- `OPENAI_API_BASE`
- `OPENROUTER_MODEL`
- `OPENAI_TIMEOUT_SECONDS`
- `OPENAI_MAX_RETRIES`
- `LLM_WARN_INPUT_TOKENS`
- `LLM_MAX_TOKENS`
- `LLM_REASONING_EFFORT`
- `LLM_CACHE_ENABLED`
- `LLM_CACHE_DB_PATH`
- `LLM_CACHE_TTL_SECONDS`
- `SEGMENT_CHUNK_MAX_TOKENS`
- `SEGMENT_CHUNK_OVERLAP_TOKENS`
- `SEGMENT_CHUNK_DELAY_SECONDS`
- `MAX_UPLOAD_BYTES`
- `RATE_LIMIT_ENABLED`
- `RATE_LIMIT_WINDOW_SECONDS`
- `RATE_LIMIT_ANALYZE_REQUESTS`
- `RATE_LIMIT_REWRITE_REQUESTS`
- `RATE_LIMIT_CHAT_REQUESTS`
- `SESSION_TTL_SECONDS`
- `SESSION_MAX_ENTRIES`
- `CHAT_MAX_CONTEXT_CHARS`
- `CHAT_MAX_HISTORY_TURNS`
- `EVALUATE_BATCH_SIZE`
- `CORS_ORIGINS`

Rules:

- Never commit secrets.
- When adding a new setting, define it in `Settings` and give it a sensible default where possible.
- If a setting affects runtime behavior, update this file and any user-facing README content in the same change.

## Documentation Policy

Documentation updates are part of the change, not follow-up work. If you modify:

- API behavior
- environment variables
- prompts or pipeline stages
- local development commands

then update the relevant Markdown in the same commit. At minimum, keep `AGENTS.md` accurate. Use `backend/scripts/check_docs_updated.py` if the docs policy is being enforced in local workflows.

## Extension Notes

The current `ContractState` already reserves fields for future stages such as clause evaluation, contradiction detection, and final reporting. If you implement those stages:

1. Extend state deliberately rather than creating parallel ad hoc payloads.
2. Keep each stage in its own node file.
3. Define schemas before parsing model output.
4. Return stable JSON shapes from the API.
5. Add tests and update docs together.
