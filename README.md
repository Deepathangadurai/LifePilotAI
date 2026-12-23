# LifePilot AI

**An Intelligent Personal AI Agent for Planning, Productivity, and Everyday Life.**

LifePilot AI is a full-stack AI-powered personal assistant that understands user instructions, manages daily activities, creates adaptive schedules, tracks goals, and provides personalized guidance through natural conversations.

## Overview

LifePilot AI combines an intelligent AI agent with persistent personal productivity tools.

### Core Capabilities

- **AI Assistant:** Natural conversations, voice input, tool calling, and personalized assistance.
- **Smart Planner:** Adaptive daily schedules, task management, and progress tracking.
- **Reminders:** One-time and recurring reminders with Web Push and Android notifications.
- **Personal Memory:** User profiles, contextual information, and editable AI memories.
- **Project Management:** Project creation, milestones, and actionable steps.
- **Career Manager:** Career roadmaps, job tracking, and AI resume analysis.
- **Creator Studio:** YouTube content planning and blogging management.
- **Personal Growth:** Online earning workspace, daily reviews, and goal tracking.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| Animations | Motion |
| Backend | Python, FastAPI |
| Database | SQLite, PostgreSQL |
| ORM & Migrations | SQLAlchemy, Alembic |
| AI Integration | Google Gemini, Anthropic, Ollama |
| Mobile | Capacitor 7 |
| Notifications | Web Push, Capacitor Local Notifications |

## Project Structure

```text
lifepilot/
├── backend/       # FastAPI, AI agent, database and scheduler
├── frontend/      # React application and Android project
├── .github/       # GitHub Actions workflows
├── .env.example   # Environment configuration
└── start-local.ps1
```

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js and npm
- Git
- AI provider API key (for cloud AI features)

### 1. Clone Repository

```bash
git clone YOUR_REPOSITORY_URL
cd lifepilot
```

### 2. Configure Environment

```powershell
Copy-Item .env.example .env
```

Add your AI configuration to `.env`:

```env
AI_API_KEY=your_api_key
AI_MODEL=your_model_id

DATABASE_URL=sqlite:///./lifepilot.db
APP_URL=http://localhost:5173
COOKIE_SECURE=false
```

### 3. Install Backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
```

### 4. Install Frontend

```powershell
cd ..\frontend
npm install
```

### 5. Run Application

Return to the project root:

```powershell
cd ..
.\start-local.ps1
```

Open **http://localhost:5173**.

## AI Configuration

LifePilot supports multiple AI providers.

**Google Gemini**

```env
AI_API_KEY=your_gemini_api_key
AI_MODEL=your_available_model_id
```

**Anthropic Claude**

```env
AI_API_KEY=your_anthropic_api_key
AI_MODEL=your_available_model_id
```

**Ollama**

```env
AI_BASE_URL=http://localhost:11434
AI_MODEL=your_model_id
```

## Additional Commands

```bash
# Frontend production build
cd frontend && npm run build

# Backend tests
cd backend && python -m pytest

# Database migrations
alembic upgrade head
```

## Documentation

- `DEPLOYMENT_GUIDE.md` — Deployment instructions.
- `ANDROID_SETUP.md` — Android application setup.
- `API_DOCUMENTATION.md` — API reference.
- `DATABASE_SCHEMA.md` — Database structure.

## Vision

LifePilot AI aims to make everyday life more organized through intelligent assistance, adaptive planning, and personalized productivity.

**LifePilot AI — Your Personal AI Life Companion.**