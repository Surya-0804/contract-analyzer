import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ApiError,
  analyzeContract,
  rewriteClause,
  sendChatMessage,
  validatePdfFile,
} from "../src/api/analyzeContract.ts";
import { computeWordDiff } from "../src/utils/textDiff.ts";

describe("validatePdfFile", () => {
  it("accepts valid PDF files under 10MB", () => {
    const file = new File(["%PDF-1.4 sample"], "contract.pdf", {
      type: "application/pdf",
    });
    assert.doesNotThrow(() => validatePdfFile(file));
  });

  it("rejects non-PDF files", () => {
    const file = new File(["hello"], "notes.txt", { type: "text/plain" });
    assert.throws(
      () => validatePdfFile(file),
      (err: unknown) => err instanceof ApiError && err.code === 400,
    );
  });

  it("rejects oversized PDF files", () => {
    const oversized = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.pdf", {
      type: "application/pdf",
    });
    assert.throws(
      () => validatePdfFile(oversized),
      (err: unknown) => err instanceof ApiError && err.code === 400,
    );
  });
});

describe("API client error handling", () => {
  it("surfaces backend detail on 400 from /analyze", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ detail: "Uploaded PDF file is empty." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });

    try {
      const file = new File(["%PDF"], "empty.pdf", { type: "application/pdf" });
      await assert.rejects(
        () => analyzeContract(file),
        (err: unknown) =>
          err instanceof ApiError &&
          err.code === 400 &&
          err.message === "Uploaded PDF file is empty.",
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("returns answer from sendChatMessage and handles 404 session expiration", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ answer: "30 days." }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });

    try {
      const answer = await sendChatMessage("sess-1", "Notice?");
      assert.equal(answer, "30 days.");
    } finally {
      globalThis.fetch = originalFetch;
    }

    globalThis.fetch = async () => new Response("{}", { status: 404 });
    try {
      await assert.rejects(
        () => sendChatMessage("missing", "Notice?"),
        (err: unknown) => err instanceof ApiError && err.code === 400,
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("returns rewritten_text and explanation from rewriteClause", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          rewritten_text: "Capped at 12 months.",
          explanation: "Caps liability.",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );

    try {
      const result = await rewriteClause("Unlimited liability.", "Uncapped.");
      assert.deepEqual(result, {
        rewritten_text: "Capped at 12 months.",
        explanation: "Caps liability.",
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe("computeWordDiff", () => {
  it("identifies removed and added phrases between original and revised text", () => {
    const tokens = computeWordDiff(
      "Employee bears unlimited liability.",
      "Employee liability is capped at 12 months.",
    );

    assert.ok(tokens.some((t) => t.type === "remove" && t.text.includes("unlimited")));
    assert.ok(tokens.some((t) => t.type === "add" && t.text.includes("capped")));
    assert.ok(tokens.some((t) => t.type === "equal" && t.text.includes("Employee")));
  });
});
