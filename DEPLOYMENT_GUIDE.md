# Deployment
Needs an always-on host with Python 3.12, Node 22, PostgreSQL and HTTPS. Hosting may cost money.
1. Set the variables in `.env.example` in your host's environment settings (the app does not read a `.env` file itself).
2. Build: `cd frontend && npm ci && npm run build && rm -rf ../backend/static && cp -r dist ../backend/static && cd ../backend && pip install -r requirements.txt`
3. In `backend`, run `alembic upgrade head`.
4. Keep two processes running from `backend`: `uvicorn main:app --host 127.0.0.1 --port 8000 --proxy-headers` and `python worker.py` (exactly one). If your host routes traffic to a public port, use `--host 0.0.0.0` and its port.
5. Put HTTPS in front using your host's built-in option or a reverse proxy.
6. Back up the PostgreSQL database regularly.
