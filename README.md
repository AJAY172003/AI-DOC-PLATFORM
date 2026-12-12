# AI Document Q&A Platform

A production-grade, AI-native document Q&A platform with RAG pipelines, agentic workflows, and LLM-integrated features — built with FastAPI, React, Gemini API, and PostgreSQL + pgvector.

## Architecture

```
┌──────────────┐
│   Vercel      │
│ (React app)   │
└──────┬───────┘
       │
┌──────▼───────┐
│   Render      │
│  (FastAPI)    │
└──┬───────┬───┘
   │       │
┌──▼───────┐ ┌──▼───────────┐
│ Supabase  │ │ Gemini API   │
│ Postgres  │ │ (free tier)  │
│ + pgvector│ └──────────────┘
│ + Storage │
└───────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React + TypeScript + Tailwind CSS |
| Backend | Python + FastAPI |
| Database | Supabase PostgreSQL + pgvector |
| LLM | Google Gemini API (free tier) |
| Embeddings | Gemini text-embedding-004 |
| Agent | LangChain + LangGraph |
| File Storage | Supabase Storage |
| Deployment | Render (backend) + Vercel (frontend) |
| CI/CD | GitHub Actions |

## Features

- **Document Ingestion** — Upload PDFs/DOCX, auto-chunk and embed
- **RAG Q&A** — Ask questions, get answers with source citations
- **Agentic Workflows** — AI agent with tools: search, summarize, compare, export
- **Guardrails** — Hallucination detection, relevance scoring
- **Metrics Dashboard** — Token usage, cost, latency tracking
- **Evaluation** — RAGAS-based retrieval quality testing

## Setup

### Prerequisites

1. [Supabase](https://supabase.com) account (free tier)
2. [Google AI Studio](https://aistudio.google.com/apikey) — get a free Gemini API key
3. Python 3.11+
4. Node.js 18+

### 1. Supabase Setup

- Create a new project at supabase.com
- Go to SQL Editor and run the migrations in `backend/migrations/` in numerical order.
- Copy your project URL and anon key from Settings > API

### Google sign-in

1. In Google Cloud, configure the OAuth consent screen and create an OAuth client ID of type **Web application**. Add your frontend origins (for example `http://localhost:5173` and your Vercel URL) to its authorized JavaScript origins. Add test users while the consent screen is in testing mode.
2. Set `GOOGLE_CLIENT_ID` on the backend and `VITE_GOOGLE_CLIENT_ID` on the frontend to that same client ID. The frontend variable is embedded at build time, so redeploy the frontend after changing it. No client secret is needed for this flow.
3. Apply `backend/migrations/003_google_auth.sql` before deploying the updated backend. It enables row-level security to block direct anonymous access via Supabase; the backend database role must bypass RLS because the backend performs the ownership checks.
4. Existing documents, chat messages, and metrics remain in the database but are unowned and inaccessible to accounts. Assign their `owner_id` to the intended Google account's stable `sub` identifier only if you want to migrate them.

Sessions last until the Google ID token expires or the user signs out; users then sign in again. Evaluation results are stored in memory per user and are lost on backend restart.

### Chat history

Apply `backend/migrations/004_conversations.sql` after the Google sign-in migration before deploying the backend and frontend with chat history. New document chats are saved per account and can be reopened or deleted. Messages created before this migration are not assigned to a conversation. The backend database role must bypass RLS, as described above.

### Personal Gemini keys

Apply `backend/migrations/005_gemini_keys.sql` before deploying this backend. Set a persistent `GEMINI_KEYS_ENCRYPTION_KEY` secret on the backend, generated once with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`. Back up this secret securely: changing or losing it makes saved keys unreadable. Keys are encrypted before storage and are only returned masked. Backend access must bypass RLS; all key operations are scoped to the authenticated account.

Chat and agent requests use the shared backend key by default, then automatically try the user's saved keys on a quota error. A selected personal key is tried first; other personal keys are tried on quota errors. Settings applies this to chat retrieval, generation, and agent tools; uploads and evaluation continue using the shared key. Settings counters show chat and agent attempts initiated by this app, not Gemini API calls, provider quota, or remaining usage. Google applies limits to projects and models, and one app request may make multiple Gemini calls. Consult Google AI Studio for authoritative usage.

### 2. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Fill in your Supabase and Gemini credentials in .env
uvicorn app.main:app --reload
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Set VITE_API_URL to your backend URL
npm run dev
```

### 4. Deploy

- **Backend → Render**: Connect GitHub repo, set root to `backend/`
- **Frontend → Vercel**: Connect GitHub repo, set root to `frontend/`
- **Database**: Already on Supabase

## Project Structure

```
ai-doc-platform/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry
│   │   ├── config.py            # Environment config
│   │   ├── routes/              # API endpoints
│   │   ├── services/            # Business logic
│   │   ├── models/              # DB models + schemas
│   │   ├── tools/               # Agent tools
│   │   └── utils/               # Helpers
│   ├── migrations/              # SQL migrations
│   ├── tests/                   # Tests + evals
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── pages/               # Route pages
│   │   ├── components/          # UI components
│   │   ├── hooks/               # Custom hooks
│   │   ├── services/            # API client
│   │   └── types/               # TypeScript types
│   └── package.json
└── deploy/
    ├── render.yaml
    └── vercel.json
```

## License

MIT
