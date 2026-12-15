from __future__ import annotations

import fitz
import pytest

from app.nodes.ingestion import IngestionNode


def _make_pdf_bytes(pages: list[str]) -> bytes:
    doc = fitz.open()
    try:
        for text in pages:
            page = doc.new_page()
            if text:
                page.insert_text((72, 72), text)
        return doc.tobytes()
    finally:
        doc.close()


def test_ingestion_extracts_text_and_metadata_from_pdf():
    pdf_bytes = _make_pdf_bytes(["Clause 1: Notice period is 30 days."])
    node = IngestionNode()

    text, metadata = node.ingest_with_metadata(pdf_bytes)

    assert "Notice period is 30 days." in text
    assert metadata == {"page_count": 1, "file_size_bytes": len(pdf_bytes)}


def test_ingestion_respects_max_pages():
    pdf_bytes = _make_pdf_bytes(["First page text", "Second page text"])
    node = IngestionNode(max_pages=1)

    text, metadata = node.ingest_with_metadata(pdf_bytes)

    assert "First page text" in text
    assert "Second page text" not in text
    assert metadata["page_count"] == 2


def test_ingestion_rejects_invalid_and_oversized_inputs():
    node = IngestionNode(max_bytes=16)

    with pytest.raises(ValueError, match="bytes-like"):
        node.ingest_with_metadata("not-bytes")  # type: ignore[arg-type]

    with pytest.raises(ValueError, match="file too large"):
        node.ingest_with_metadata(b"x" * 32)

    with pytest.raises(ValueError, match="Invalid or corrupted PDF"):
        IngestionNode().ingest_with_metadata(b"not a pdf")


def test_ingestion_rejects_blank_scanned_pdf():
    blank_pdf = _make_pdf_bytes([""])

    with pytest.raises(ValueError, match="No extractable text found"):
        IngestionNode().ingest_with_metadata(blank_pdf)
