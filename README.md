# LifePilot AI (Phase 1)
Backend: `cd backend && pip install -r requirements.txt && alembic upgrade head && uvicorn main:app --reload`
Frontend: `cd frontend && npm install && npm run dev`, then open http://localhost:5173
Tests: `cd backend && python -m pytest`

Environment: `DATABASE_URL` (default SQLite; for PostgreSQL use `postgresql+psycopg://user:pass@host/db`), `COOKIE_SECURE=true` behind HTTPS.

## Progress
- [x] Accounts, private tasks, dark UI, orb (idle, working, error)
- [ ] PostgreSQL verification, Alembic, rate limiting, password reset, onboarding
- [ ] AI chat and memory, planner, reminders, other modules, PWA/Android, deployment

## Assistant
Set `AI_API_KEY` (Anthropic API key, paid usage) before starting the backend. `AI_MODEL` is optional.
Now built: chat with task, reminder and memory tools; profile. Reminders show only while the app is open (no push yet). Chat history is not stored.

## Notifications
1. `cd backend && python make_keys.py`, then set both printed variables and `VAPID_SUBJECT=mailto:you@example.com` for the API and the worker. Keep the private key secret.
2. Run exactly one `python worker.py` beside the API, with the same `DATABASE_URL`.
3. In the app choose "Turn on notifications". A phone needs the site served over HTTPS.
Reminders are kept in the database, so they survive restarts. Delivery is not guaranteed.

## Upgrading and password reset
If you ran an earlier version, delete the old `backend/lifepilot.db` (its test data is lost), then run `alembic upgrade head`.
Reset email needs `SMTP_HOST` (SSL, port 465), `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` and `APP_URL`.
Rate limits are held per API process and by client IP; behind a proxy, configure forwarded headers.
