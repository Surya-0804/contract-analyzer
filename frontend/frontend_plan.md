# Contract Risk Analyzer — Frontend Build Plan

Hand this whole doc to the agent as the task brief. It assumes the existing
Vite + React + TS + pnpm + make setup described in `AGENTS.md`, and the
sample response already saved at `src/mocks/sampleAnalysis.json`.

---

## 0. Source of truth for data shape

Backend returns (see `src/mocks/sampleAnalysis.json`):

```ts
type ClauseType =
  | "Non_Compete"
  | "Notice_Period"
  | "IP_Assignment"
  | "Lock_In"
  | "Compensation"
  | "Liability"
  | "Other";

interface Clause {
  clause_id: number;
  heading: string;
  raw_text: string;
  clause_type: ClauseType;
  risk_score: 1 | 2 | 3 | 4 | 5;
  risk_reasoning: string;
}

interface AnalysisResult {
  clauses: Clause[];
  contradictions: string[];
  final_report: string; // markdown
  total: number;
}
```

Errors: `400` (bad/empty PDF), `502` (bad LLM JSON / provider HTTP error),
`503` (rate limited). The UI must handle all three distinctly, not just a
generic "something went wrong."

---

## 1. Build order (tell the agent to do this in sequence, not all at once)

1. **Types + mock data wiring** — `src/types/contract.ts` mirrors the shape
   above. Build everything against `sampleAnalysis.json` first. Do not wire
   the real `fetch` call until the UI works end-to-end on mock data.
2. **Upload screen** — file picker, drag-drop, client-side `.pdf` check,
   10MB size check, loading state.
3. **Results layout shell** — empty states for zero clauses / zero
   contradictions before filling in real cards.
4. **Clause list + ClauseCard** — color-coded by `risk_score`.
5. **Contradiction panel**.
6. **Final report renderer** (markdown → HTML).
7. **Real API integration** — replace mock with `POST /api/v1/analyze`,
   wire real error states.
8. **Polish pass** — empty/loading/error states, responsive layout.

Tell the agent explicitly: _don't jump to step 7 before 1–6 are visually
working against the mock JSON._ This keeps it from building blind.

---

## 2. Component architecture

```
src/
├── types/
│   └── contract.ts            # Clause, AnalysisResult, ClauseType
├── mocks/
│   └── sampleAnalysis.json    # already exists
├── api/
│   └── analyzeContract.ts     # POST /api/v1/analyze, typed, throws ApiError
├── hooks/
│   └── useAnalysis.ts         # upload -> loading/error/result state machine
├── components/
│   ├── upload/
│   │   ├── UploadDropzone.tsx
│   │   └── UploadDropzone.css
│   ├── results/
│   │   ├── ResultsLayout.tsx       # orchestrates the three panels below
│   │   ├── ClauseList.tsx
│   │   ├── ClauseCard.tsx          # single clause, risk-colored
│   │   ├── ContradictionPanel.tsx
│   │   ├── FinalReport.tsx         # renders final_report markdown
│   │   └── RiskBadge.tsx           # small reusable 1-5 badge
│   └── shared/
│       ├── ErrorBanner.tsx
│       ├── LoadingState.tsx
│       └── EmptyState.tsx
├── App.tsx                    # routes between Upload and Results state
└── App.css
```

Naming and indentation follow `AGENTS.md` already (PascalCase components,
camelCase functions/hooks, 2-space indent).

---

## 3. State management

No global state library needed for v1 — this is a single linear flow:
`idle → uploading → success | error`. Use one hook:

```ts
// src/hooks/useAnalysis.ts
type Status = "idle" | "uploading" | "success" | "error";

interface AnalysisState {
  status: Status;
  result: AnalysisResult | null;
  error: { code: 400 | 502 | 503 | "network"; message: string } | null;
}
```

`App.tsx` holds this single hook's state and conditionally renders
`UploadDropzone` or `ResultsLayout`. No router needed for v1 — it's one
screen that changes mode, not multiple pages.

---

## 4. Risk visualization rules (be explicit with the agent here)

Risk score → color mapping, used consistently in `ClauseCard` and
`RiskBadge`:

- `1–2` → green / safe
- `3` → amber / moderate
- `4–5` → red / high risk

Sort `ClauseList` by `risk_score` descending by default — the whole point
of the tool is surfacing what matters first, don't make the user scan a
PDF-order list to find the dangerous clause.

`ContradictionPanel` should visually stand out (distinct from clause cards)
since contradictions span multiple clauses, not one.

---

## 5. Markdown rendering for `final_report`

`final_report` is a markdown string from the backend. Don't hand-roll a
parser. Use `react-markdown` (lightweight, no remark plugins needed for v1
unless tables show up in real reports — check the sample first).

```
pnpm add react-markdown
```

---

## 6. Error handling contract

Map backend status codes to specific, human messages — not "Error: 502":

| Status          | UI message                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------- |
| 400             | "This PDF couldn't be read. Make sure it's a text-based PDF, under 10MB, with selectable text." |
| 502             | "The analysis service returned an unexpected response. Try again in a moment."                  |
| 503             | "The analysis service is busy right now. Please retry shortly."                                 |
| network/timeout | "Couldn't reach the server. Check your connection and try again."                               |

This goes in `ErrorBanner.tsx`, driven by the `error.code` from the hook.

---

## 7. What NOT to build in v1

- No auth, no multi-file batches, no persistence/history of past analyses
  (backend is stateless per the README — don't get ahead of it).
- No client-side OCR or scanned-PDF handling — backend already rejects
  these with 400, just surface that message.
- No drag-and-drop reordering, no clause editing — this is a read-only
  report viewer.

---

## 8. Definition of done for this pass

- `make build` and `make lint` pass.
- Upload → mock result renders all clauses, contradictions, and report
  correctly from `sampleAnalysis.json` with zero console errors.
- All three error codes (400/502/503) render distinct, correct messages
  when the hook is fed synthetic errors (test by temporarily forcing them).
- Swapping the mock call for the real `fetch` to `/api/v1/analyze`
  requires touching only `src/api/analyzeContract.ts` — no component
  changes.
