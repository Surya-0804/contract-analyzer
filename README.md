# Contract Lens

Contract Lens (`contract-analyzer`) is a full-stack application that extracts, analyzes, and evaluates clauses from uploaded contract PDFs to generate structured risk reports, along with conversational AI features and auto-redlining capabilities.

## Features

- **Upload & Analyze**: Upload PDF contracts and get structured extraction of clauses and their risk levels.
- **Clause Segmentation**: Automatically splits contract text into semantic clauses using LLMs.
- **Risk Evaluation**: Classifies clauses and assigns risk scores based on a static legal knowledge base.
- **Contradiction Detection**: Cross-references all clauses to find logical and numerical contradictions.
- **Auto-Redlining (Rewrite)**: Automatically rewrite high-risk clauses to be more neutral and balanced using LLMs.
- **Contract Chat**: Conversational UI to ask the AI questions directly based on the uploaded contract text.

## Tech Stack

- **Backend**: Python, FastAPI, LangChain, PyMuPDF
- **Frontend**: React, TypeScript, Vite, Framer Motion
- **LLM**: OpenRouter (or Groq/OpenAI compatible APIs) using structured JSON output.

## Getting Started

### Backend
Navigate to the `backend/` directory, set up your `.env` (refer to `.env.example`), install dependencies via `uv`, and run `make run` to start the API on port 8000.

### Frontend
Navigate to the `frontend/` directory, copy `.env.example` to `.env` (setting `VITE_API_URL`), install dependencies via `make install` (uses `pnpm`), and run `make dev` to start the development server.

See the specific README files in `backend/` and `frontend/` for more detailed instructions.
