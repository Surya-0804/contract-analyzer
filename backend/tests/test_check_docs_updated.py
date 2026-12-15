from __future__ import annotations

from pathlib import Path

from scripts import check_docs_updated


def test_check_docs_updated_requires_markdown_for_watched_files():
    assert check_docs_updated.main(["backend/app/core/llm.py"]) == 1
    assert check_docs_updated.main(["backend/app/core/llm.py", "backend/AGENTS.md"]) == 0
    assert check_docs_updated.main(["frontend/src/App.tsx"]) == 0


def test_is_watched_handles_repo_root_and_backend_relative_paths():
    assert check_docs_updated._is_watched(Path("backend/app/state.py")) is True
    assert check_docs_updated._is_watched(Path("app/state.py")) is True
    assert check_docs_updated._is_watched(Path("backend/README.md")) is False
