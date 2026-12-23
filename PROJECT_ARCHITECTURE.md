# Architecture
React app -> FastAPI -> PostgreSQL (SQLite in development). `worker.py` sends due reminders by web push. `agent.py` calls the AI provider and runs validated tools. Every query is scoped to the signed-in user.
