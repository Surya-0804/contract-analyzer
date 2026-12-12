from __future__ import annotations

import time
import uuid
from collections import OrderedDict
from dataclasses import dataclass, field
from typing import Any, List, TypedDict


class Clause(TypedDict, total=False):
    clause_id: int
    heading: str
    raw_text: str

    # Filled in evaluate node
    clause_type: str  # Evaluated category such as Notice_Period or Liability
    risk_score: int  # 1 (safe) -> 5 (high risk)
    risk_reasoning: str


class ContractState(TypedDict, total=False):
    # Input
    file_bytes: bytes

    # Ingestion
    raw_pdf_text: str
    document_metadata: dict

    # Shared controller memory
    goal: str
    plan: List[str]
    step_logs: List[dict[str, Any]]
    retry_counts: dict[str, int]

    # Pipeline outputs
    clauses: List[Clause]
    contradictions: List[str]
    final_report: str
    llm_metadata: dict


@dataclass
class ContractSession:
    """In-memory chat session for an analyzed contract."""

    raw_pdf_text: str
    expires_at: float
    clauses: list[Clause] = field(default_factory=list)
    history: list[dict[str, str]] = field(default_factory=list)


class SessionStore:
    """Bounded, TTL-evicting in-memory store for contract chat sessions."""

    def __init__(self, max_entries: int = 100, ttl_seconds: int = 3600):
        self.max_entries = max_entries
        self.ttl_seconds = ttl_seconds
        self._sessions: OrderedDict[str, ContractSession] = OrderedDict()

    def _prune(self, now: float | None = None) -> None:
        current = time.monotonic() if now is None else now
        expired = [key for key, item in self._sessions.items() if item.expires_at <= current]
        for key in expired:
            self._sessions.pop(key, None)
        while len(self._sessions) > self.max_entries:
            self._sessions.popitem(last=False)

    def create(
        self,
        raw_pdf_text: str,
        *,
        clauses: list[Clause] | None = None,
        ttl_seconds: int | None = None,
        max_entries: int | None = None,
    ) -> str:
        if max_entries is not None:
            self.max_entries = max_entries
        effective_ttl = self.ttl_seconds if ttl_seconds is None else ttl_seconds
        now = time.monotonic()
        self._prune(now)
        session_id = str(uuid.uuid4())
        self._sessions[session_id] = ContractSession(
            raw_pdf_text=raw_pdf_text,
            expires_at=now + max(1, effective_ttl),
            clauses=list(clauses or []),
        )
        self._prune(now)
        return session_id

    def get(self, session_id: str) -> ContractSession | None:
        now = time.monotonic()
        self._prune(now)
        session = self._sessions.get(session_id)
        if session is None:
            return None
        self._sessions.move_to_end(session_id)
        return session

    def clear(self) -> None:
        self._sessions.clear()

    def __contains__(self, session_id: object) -> bool:
        if not isinstance(session_id, str):
            return False
        return self.get(session_id) is not None

    def __len__(self) -> int:
        self._prune()
        return len(self._sessions)


SESSION_STORE = SessionStore()
