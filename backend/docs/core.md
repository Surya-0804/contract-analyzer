# Core Modules

This document covers the modules in `app/core/`.

## `app/core/settings.py`

### Purpose

Loads runtime settings from `backend/.env` and caches them for reuse.

### Inputs and outputs

- Input: environment variables such as `OPENAI_API_KEY`, `OPENAI_API_BASE`, `OPENROUTER_MODEL`, and chunking settings.
- Output: a `Settings` object returned by `get_settings()`.

### Key logic

- Uses `pydantic-settings` to read `.env` values.
- Defines defaults for LLM timeouts, retries, token warnings, and segment chunk sizing.
- Uses `@lru_cache` so settings are parsed once per process.

### Pipeline fit

This module supplies configuration to the LLM helpers and the segment node.

### Example

```python
from app.core.settings import get_settings

settings = get_settings()
model_name = settings.openrouter_model
```

## `app/core/llm_cache.py`

### Purpose

Provides a persistent, thread-safe SQLite response cache for LLM calls keyed by formatted prompt messages, output schema, and model generation settings.

### Inputs and outputs

- Input: formatted LangChain messages, target Pydantic schema, and model/settings snapshot.
- Output: cached validated JSON string and metadata on hits, or `None` on misses/expirations.

### Key logic

- `build_cache_key(...)` computes a deterministic SHA-256 hash of messages, schema, and settings (`model`, `base_url`, `temperature`, `max_tokens`, `reasoning_effort`, `model_kwargs`).
- `SQLiteLLMCache` stores entries in `.cache/llm_cache.sqlite3` (WAL mode, or the system temp directory on Vercel) with optional TTL eviction (`LLM_CACHE_TTL_SECONDS`).
- `get_llm_cache()` returns the configured cache instance or `None` when `LLM_CACHE_ENABLED=false`.

## `app/core/llm.py`

### Purpose

Centralizes model creation, JSON parsing, token estimation, response caching, and LLM error handling.

### Inputs and outputs

- Input: model names, prompts, payload dictionaries, and output schema classes.
- Output: configured LLM clients, parsed Pydantic models, usage metadata, or structured errors.

### Key logic

- `get_llm(...)` creates `ChatOpenAI` with JSON output enabled by default, explicit `max_tokens` (`LLM_MAX_TOKENS`), and automatic `"low"` `reasoning_effort` for Groq `gpt-oss` models unless overridden.
- `estimate_tokens(...)` uses `tiktoken` with a character-based fallback when encodings are unavailable offline.
- `parse_model_json(...)` strips `<think>` blocks and code fences, extracts the first valid JSON value, and validates it with a Pydantic schema.
- `invoke_json_llm(...)` checks `SQLiteLLMCache` before calling the provider, falls back to non-JSON mode if the provider returns `json_validate_failed`, caches successful outputs, and converts provider failures into backend-friendly exceptions.
- `invoke_structured_llm(...)` supports LangChain structured output flows, though the current nodes use `invoke_json_llm(...)`.

### Pipeline fit

Every LLM-backed stage depends on this module:

- `segment_node(...)`
- `evaluate_node(...)`
- `contradict_node(...)`
- `report_node(...)`

### Example

```python
result, metadata = await invoke_json_llm(
    llm,
    prompt,
    payload,
    OutputSchema,
)
```

## `app/core/logging_utils.py`

### Purpose

Provides request-aware logging helpers and root logger configuration.

### Inputs and outputs

- Input: log messages, optional request IDs, and logging config values.
- Output: formatted log records and `AppLogger` wrappers.

### Key logic

- Stores the current request ID in a `ContextVar`.
- `RequestFormatter` injects timestamps and request IDs into log output.
- `configure_logging(...)` attaches file and console handlers.
- `get_logger(...)` returns a thin wrapper that prefixes logs with request context.

### Pipeline fit

Used across the backend so node and LLM logs can be correlated during a request.

### Example

```python
logger = get_logger(__name__)
logger.info("segment_node: starting clause extraction")
```
