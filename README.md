# LifePilot AI

LifePilot AI is a full-stack personal productivity and AI planning workspace built with **React 19**, **Tailwind CSS v4**, **Motion**, **FastAPI**, **SQLAlchemy**, **Alembic**, and **Capacitor** (PWA + Android). It adapts across desktop, tablet, and mobile viewports with an animated AI companion orb, voice input, and persistent personal planning tools.

## Features

- **Dashboard**: Time-aware greetings, optional onboarding wizard, animated `LifePilotOrb`, task checklist, overview gauges, today's schedule snapshot, AI suggestions, and upcoming reminder preview.
- **AI Assistant**: Conversational copilot with multi-turn tool calling (`create_task`, `complete_task`, `set_schedule`, `create_reminder`, `create_project`, `add_step`, `remember`), browser voice input (`SpeechRecognition`), Daily Check-in planner, and quick prompt chips.
- **Daily Planner & Daily Review**: Time-blocked daily schedules with overlap validation, priority badges, `Today` / `This Week` / `This Month` progress rings, carry-over for unfinished blocks, and evening reflection notes.
- **Calendar**: Month, Week, and Day views combining scheduled blocks, reminders, and project deadlines, plus quick event creation and a monthly activity summary.
- **Reminders & Notifications**: Priority-tagged one-time and recurring reminders (`daily`, `weekly`, `monthly`, `every:N`), 10-minute snooze, Web Push (`worker.py` + VAPID), Capacitor Android local notifications, and delivery history.
- **Goals & Module Studios**: Dedicated workspaces for **Projects**, **Career Manager** (roadmap stepper, job application tracker, AI PDF/text resume review), **YouTube Manager** (video ideas, quick AI creator tools, content tracker, weekly strip), **Online Earning**, **Blogging**, and **Memory** (`About you` profile context + editable AI memories).
- **Accounts & Security**: Cookie-backed sessions (`bcrypt` passwords), per-IP auth rate limiting, password reset emails, and account settings / deletion.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion (`motion/react`), Capacitor 7 (`@capacitor/core`, `@capacitor/android`, `@capacitor/local-notifications`)
- **Backend**: FastAPI, SQLAlchemy 2, Alembic, Pydantic, `httpx`, `pypdf`, `pywebpush`, `bcrypt`, `uvicorn`
- **Database**: SQLite (`sqlite:///./lifepilot.db`) for local development; PostgreSQL (`psycopg`) for production

## Project Structure

```text
lifepilot/
├── backend/                # FastAPI API, AI agent adapter, Alembic migrations, push worker, pytest suite
│   ├── main.py             # Auth, sessions, tasks, rate limiting, static SPA mount
│   ├── agent.py            # Gemini / Anthropic / Ollama AI client, tool execution, state/memories
│   ├── planner.py          # Daily blocks, carry-over, reviews, calendar feed
│   ├── reminders.py        # Recurring reminders, snooze, Web Push delivery & history
│   ├── projects.py         # Projects & steps across project/career/content/earning/blog areas
│   ├── records.py          # Trackers (job, content, earning) & account settings
│   ├── resume.py           # PDF/text resume review endpoint
│   ├── account.py          # Password reset & account deletion
│   ├── worker.py           # Background Web Push notification worker
│   └── tests/              # Pytest API and isolation tests
├── frontend/               # React + Vite + Capacitor Android app
│   ├── src/                # AppShell, LifePilotOrb, views, API client, native bridge
│   ├── public/             # PWA manifest, service worker, icons, favicon
│   └── android/            # Capacitor Android project
├── start-local.ps1         # Windows PowerShell helper that loads .env and starts backend + frontend
├── .env.example            # Environment variable template
└── .github/workflows/      # Android debug APK GitHub Actions workflow
```

## Environment Setup

The backend reads configuration from process environment variables (it does **not** load `.env` automatically on its own—`start-local.ps1` loads `.env` for local Windows development).

### 1. Create `.env`
Copy `.env.example` to `.env` in the repository root (`d:\lifepilot\.env`):

```powershell
Copy-Item .env.example .env
```

### 2. Configure Variables

| Variable | Required | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | No | `sqlite:///./lifepilot.db` | SQLite locally; use `postgresql+psycopg://USER:PASSWORD@HOST/lifepilot` in production |
| `COOKIE_SECURE` | No | `false` | Keep `false` on local `http://localhost`; set `true` behind HTTPS |
| `APP_URL` | For reset/Android | `http://localhost:5173` | Base frontend URL used in password reset links (and `set-url.mjs`) |
| `FORWARDED_ALLOW_IPS` | Prod proxy | `127.0.0.1` | Trusted reverse proxy IP for forwarded headers |
| `AI_API_KEY` | For AI features | — | API key for **Google Gemini** (`AIza…` or `AQ.…`) or **Anthropic Claude** (`sk-ant-…`) |
| `AI_MODEL` | No | Provider default | Optional model override (e.g., `gemini-2.5-flash`, `gemini-3.5-flash-lite`, or a Claude/Ollama model) |
| `AI_BASE_URL` | Ollama only | `http://localhost:11434` | Anthropic-compatible local server URL (disables web search; no paid key needed) |
| `VAPID_PUBLIC_KEY` | Web Push | — | Generated via `cd backend && python make_keys.py` |
| `VAPID_PRIVATE_KEY` | Web Push | — | Generated via `cd backend && python make_keys.py` (keep secret) |
| `VAPID_SUBJECT` | Web Push | `mailto:you@example.com` | Contact URI required by VAPID & `worker.py` |
| `SMTP_HOST` | Password reset | — | SSL SMTP host (port `465`) |
| `SMTP_USER` | Password reset | — | SMTP login username |
| `SMTP_PASSWORD` | Password reset | — | SMTP login password |
| `SMTP_FROM` | Password reset | — | Sender address for reset emails |
| `TEST_DATABASE_URL` | Tests only | Temp SQLite DB | Optional DB URL override when running `pytest` |

### 3. AI Provider Options

Set **one** of the following in `.env`:

- **Option A — Google Gemini (AI Studio or Vertex Express Mode)**
  ```ini
  AI_API_KEY=your_gemini_api_key
  AI_MODEL=gemini-3.5-flash-lite
  ```
  Keys starting with `AIza` or `AQ.` are detected automatically (`backend/agent.py` routes to `generativelanguage.googleapis.com` and falls back to Vertex AI Express Mode if an `AQ.` key returns `401`/`403`).

- **Option B — Anthropic Claude**
  ```ini
  AI_API_KEY=sk-ant-...
  # AI_MODEL=claude-sonnet-5-6
  ```

- **Option C — Local Ollama (Free, offline-capable)**
  ```ini
  AI_BASE_URL=http://localhost:11434
  AI_MODEL=your-tool-calling-model
  ```

### 4. Local `.env` Starter Example

```ini
APP_URL=http://localhost:5173
DATABASE_URL=sqlite:///./lifepilot.db
COOKIE_SECURE=false
FORWARDED_ALLOW_IPS=127.0.0.1

AI_API_KEY=your_key_here
AI_MODEL=gemini-2.5-flash
```

> **Security:** Never commit `.env` or paste API keys/tokens into `.env.example` or source files. `.gitignore` already excludes `.env`, `**/venv`, `**/node_modules`, `**/dist`, and `**/*.db`.

## Running Locally

### Backend & Frontend Installation

```powershell
# 1. Backend virtualenv & migrations
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head

# 2. Frontend dependencies
cd ..\frontend
npm install
```

### Quick Start (Windows PowerShell)

From the repository root (`d:\lifepilot`), `start-local.ps1` loads `.env` and launches the FastAPI backend (`http://127.0.0.1:8000`), the Web Push worker (if `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` are set), and the Vite dev server (`http://localhost:5173`):

```powershell
.\start-local.ps1
# Use -Restart to replace already-running processes on ports 8000 / 5173:
.\start-local.ps1 -Restart
```

### Manual Start (macOS / Linux / Custom)

```bash
# Terminal 1 (Backend - export env vars from .env first)
cd backend && alembic upgrade head && uvicorn main:app --reload

# Terminal 2 (Optional Web Push worker)
cd backend && python worker.py

# Terminal 3 (Frontend dev server, proxies /api -> http://localhost:8000)
cd frontend && npm run dev
```

Open `http://localhost:5173` in your browser.

## Push Notifications Setup

1. Generate keys:
   ```bash
   cd backend && python make_keys.py
   ```
2. Add the printed `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`, plus `VAPID_SUBJECT=mailto:you@example.com`, to `.env` (or your host environment).
3. Run **one** `python worker.py` alongside `uvicorn` sharing the same `DATABASE_URL`.
4. In the app, go to **Reminders** or **Settings -> Notifications** and enable notifications (mobile Web Push requires HTTPS).

## Building & Verification

```bash
# Frontend typecheck + production bundle
cd frontend && npm run build

# Copy production bundle so FastAPI serves it directly at /
rm -rf ../backend/static && cp -r dist ../backend/static

# Backend unit & API tests
cd ../backend && python -m pytest
```

## Additional Guides

- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — Production build and hosting setup
- [ANDROID_SETUP.md](ANDROID_SETUP.md) — Building the Android APK locally or via GitHub Actions
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) — REST endpoints (`/docs` on the running backend)
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) — Database tables and columns
