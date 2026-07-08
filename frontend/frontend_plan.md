# Contract Risk Analyzer — Frontend Build Plan

Hand this whole doc to the agent as the task brief. It assumes the existing
Vite + React + TS + pnpm + make setup described in `AGENTS.md`, and the
sample response already saved at `src/mocks/sampleAnalysis.json`.

---

## 0. Source of truth for data shape

Backend returns (see `src/mocks/sampleAnalysis.json`):

```ts
type ClauseType =
  | "Non_Compete" | "Notice_Period" | "IP_Assignment"
  | "Lock_In" | "Compensation" | "Liability" | "Other";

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
4. **Clause list** — `ClauseLedgerRow` (collapsed) first, then `ClauseEntry`
   (expanded) with the margin note, per section 4.4. Build collapsed state
   working for all 17 mock clauses before adding the expand interaction.
5. **Contradiction panel**.
6. **Final report renderer** (markdown → HTML).
7. **Real API integration** — replace mock with `POST /api/v1/analyze`,
   wire real error states.
8. **Polish pass** — empty/loading/error states, responsive layout.

Tell the agent explicitly: *don't jump to step 7 before 1–6 are visually
working against the mock JSON.* This keeps it from building blind.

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
│   │   ├── ResultsLayout.tsx       # orchestrates everything below
│   │   ├── ClauseList.tsx          # sorts by risk_score desc, renders rows
│   │   ├── ClauseLedgerRow.tsx     # collapsed: id, heading, circled score
│   │   ├── ClauseEntry.tsx         # expanded: clause text + margin note
│   │   ├── RiskCircle.tsx          # the circled score, used in both above
│   │   ├── ContradictionPanel.tsx  # "torn note" treatment
│   │   └── FinalReport.tsx         # renders final_report markdown
│   └── shared/
│       ├── ErrorBanner.tsx
│       ├── LoadingState.tsx
│       └── EmptyState.tsx
├── styles/
│   └── tokens.css             # --rl-* CSS variables from section 4.1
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

## 4. Visual design system — "carbon-copy redline"

Direction: a dark contract page styled like a carbon-copy document under a
desk lamp, with risk shown as handwritten red-pen marginalia rather than
colored badge pills. This is the signature element — don't dilute it by
also adding generic colored chips elsewhere.

### 4.1 Tokens

Give the agent this literally — don't let it invent its own dark palette.

```css
:root {
  --rl-bg:          #181B20; /* page background */
  --rl-surface:     #1F2329; /* stat boxes, panels */
  --rl-rule:        #2A3340; /* faint ruled lines + dividers */
  --rl-border:      #4A535F; /* neutral box borders */
  --rl-ink:         #E4E1D6; /* primary clause text, off-white */
  --rl-ink-muted:   #8A92A0; /* secondary text, captions */
  --rl-red:         #E2574C; /* high risk, 4-5, the "pen" color */
  --rl-amber:       #D9A441; /* mid risk, 3 */
  --rl-green:       #5FAE82; /* low risk, 1-2 */
}
```

Risk score → color mapping (replaces generic green/amber/red badges):

- `1–2` → `--rl-green`
- `3` → `--rl-amber`
- `4–5` → `--rl-red`

This color always appears in two places per clause: the circled score in
the margin, and the clause-id label above the clause text. Never introduce
a third visual style (no extra badge pill) — the circle + label pairing is
the whole system.

### 4.2 Fonts

Three fonts, three jobs. Load via Google Fonts in `index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Special+Elite&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&family=Caveat:wght@600;700&display=swap" rel="stylesheet">
```

- `Special Elite` (typewriter) — eyebrows, labels, stat box numbers, clause-id tags. Always small, always sentence case or lowercase, never the main reading text.
- `Source Serif 4` — clause headings and clause body text. This is what the user actually reads.
- `Caveat` (handwriting) — margin annotations only. Risk notes, the contradiction card's heading. Never body copy.

### 4.3 Layout pattern — ruled page + red margin rule

The results page background uses a repeating horizontal line pattern to
read as ruled paper, with a single vertical red rule near the left edge:

```css
.rl-page {
  background-color: var(--rl-bg);
  background-image: repeating-linear-gradient(
    var(--rl-bg) 0px, var(--rl-bg) 27px,
    var(--rl-rule) 27px, var(--rl-rule) 28px
  );
  position: relative;
}
.rl-page::before {
  content: "";
  position: absolute;
  left: 54px; top: 0; bottom: 0; width: 1px;
  background: var(--rl-red);
  opacity: 0.6;
}
```

Content sits in a single column with `padding-left: 80px` to clear the red
rule, same as the mockup shown in chat.

### 4.4 Clause layout — ledger vs. expanded (handles 17+ clauses)

The mockup shows 2 clauses full-width with margin notes — that's the right
look for a handful of clauses, but doesn't scale to a real contract with
17 clauses without becoming a huge scroll of handwriting. Use two states:

- **Ledger row (default)** — one line per clause: clause-id label, heading,
  and the circled risk score, nothing else. Compact, scannable, sorted by
  risk descending.
- **Expanded entry (on click)** — the full mockup treatment: clause text
  in `Source Serif 4`, the circled score, and the handwritten margin note
  in `Caveat`, in the two-column grid from the mockup.

Only auto-expand the highest-risk clause (or top 2-3) on load. Everything
else starts collapsed. This keeps the handwriting motif feeling special
instead of becoming visual noise at 17 rows.

```
ClauseList
├── ClauseLedgerRow.tsx    # collapsed: id, heading, circled score
└── ClauseEntry.tsx        # expanded: full mockup-style treatment
```

### 4.5 Mobile fallback

The two-column `grid-template-columns: 1fr 150px` (clause text | margin
note) only works above ~600px. Below that, stack the margin note directly
under the clause text, still in `Caveat`, still colored by risk — just not
side-by-side. Don't shrink the handwriting font below 15px to force the
side-by-side layout to fit; that makes it illegible instead of charming.

### 4.6 Accessibility

The circled score and underline/strikethrough marks carry meaning, not
just decoration — color and handwriting alone aren't enough:

- Always render the numeric `risk_score` as real text inside the circle
  (already in the mockup) — never an icon or color swatch alone.
- The wavy red underline on flagged text is a visual flourish; the same
  information must also exist in `risk_reasoning`, rendered as plain text
  in the margin note, not only implied by the underline.
- Circled score elements get `aria-label="Risk score: 4 of 5"`.

### 4.7 Contradictions

`ContradictionPanel` keeps the "torn note" treatment from the mockup —
dashed amber border, slight rotation, `Caveat` heading — so it reads as a
distinct artifact stapled onto the page, not just another clause card.

Sort `ClauseList` by `risk_score` descending by default — the whole point
of the tool is surfacing what matters first, don't make the user scan a
PDF-order list to find the dangerous clause.

---

## 5. Markdown rendering for `final_report`

`final_report` is a markdown string from the backend. Don't hand-roll a
parser. Use `react-markdown` (lightweight, no remark plugins needed for v1
unless tables show up in real reports — check the sample first).

Style the rendered output to match section 4 — `Source Serif 4` for body
text, `Special Elite` for headings, `--rl-ink` / `--rl-ink-muted` for color.
`react-markdown` renders plain elements (`h1`, `p`, `li`...) so this is
just CSS targeting `.rl-report h1`, `.rl-report p`, etc. — no custom
component overrides needed for v1.

```
pnpm add react-markdown
```

---

## 6. Error handling contract

Map backend status codes to specific, human messages — not "Error: 502":

| Status | UI message |
|---|---|
| 400 | "This PDF couldn't be read. Make sure it's a text-based PDF, under 10MB, with selectable text." |
| 502 | "The analysis service returned an unexpected response. Try again in a moment." |
| 503 | "The analysis service is busy right now. Please retry shortly." |
| network/timeout | "Couldn't reach the server. Check your connection and try again." |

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
