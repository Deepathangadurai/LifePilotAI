import os, secrets, hashlib
from datetime import datetime, timedelta, timezone
import bcrypt
from fastapi.responses import JSONResponse
from fastapi import FastAPI, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field, EmailStr
from sqlalchemy import create_engine, ForeignKey, String, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, Session

URL = os.getenv("DATABASE_URL", "sqlite:///./lifepilot.db")
engine = create_engine(URL)
SECURE = os.getenv("COOKIE_SECURE", "false") == "true"

class Base(DeclarativeBase): pass
class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(80))
    password: Mapped[str] = mapped_column(String(100))
class Login(Base):
    __tablename__ = "sessions"
    token: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    expires: Mapped[float]
class Task(Base):
    __tablename__ = "tasks"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    done: Mapped[bool] = mapped_column(default=False)

app = FastAPI(title="LifePilot AI")
hits: dict[str, list[float]] = {}
LIMITED = ("/api/login", "/api/register", "/api/forgot", "/api/reset", "/api/account/delete")

@app.middleware("http")
async def limit(request: Request, call_next):
    if request.url.path in LIMITED:
        now = datetime.now(timezone.utc).timestamp()
        key = request.client.host if request.client else "?"
        recent = [t for t in hits.get(key, []) if now - t < 300]
        if len(recent) >= 10: return JSONResponse({"detail": "Too many attempts. Wait 5 minutes."}, 429)
        hits[key] = recent + [now]
    return await call_next(request)

def db():
    with Session(engine) as s: yield s
def digest(t): return hashlib.sha256(t.encode()).hexdigest()
def current(request: Request, s: Session = Depends(db)):
    row = s.get(Login, digest(request.cookies.get("sid", "")))
    if not row or row.expires < datetime.now(timezone.utc).timestamp():
        raise HTTPException(401, "Please log in.")
    return s.get(User, row.user_id)

class Creds(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
class Register(Creds):
    name: str = Field(min_length=1, max_length=80)
class NewTask(BaseModel):
    title: str = Field(min_length=1, max_length=200)
class Done(BaseModel):
    done: bool

def start(s, res, u):
    token = secrets.token_urlsafe(32)
    s.add(Login(token=digest(token), user_id=u.id, expires=(datetime.now(timezone.utc)+timedelta(days=7)).timestamp()))
    s.commit()
    res.set_cookie("sid", token, httponly=True, samesite="lax", secure=SECURE, max_age=604800)
    return {"name": u.name}

@app.post("/api/register")
def register(d: Register, res: Response, s: Session = Depends(db)):
    if len(d.password.encode()) > 72: raise HTTPException(422, "Password is too long.")
    email = d.email.lower()
    if s.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "That email already has an account.")
    u = User(email=email, name=d.name, password=bcrypt.hashpw(d.password.encode(), bcrypt.gensalt()).decode())
    s.add(u); s.flush()
    return start(s, res, u)
@app.post("/api/login")
def login(d: Creds, res: Response, s: Session = Depends(db)):
    u = s.scalar(select(User).where(User.email == d.email.lower()))
    pw = d.password.encode()
    if not u or len(pw) > 72 or not bcrypt.checkpw(pw, u.password.encode()):
        raise HTTPException(401, "Email or password is incorrect.")
    return start(s, res, u)
@app.post("/api/logout")
def logout(request: Request, res: Response, s: Session = Depends(db)):
    row = s.get(Login, digest(request.cookies.get("sid", "")))
    if row: s.delete(row); s.commit()
    res.delete_cookie("sid"); return {}
@app.get("/api/me")
def me(u: User = Depends(current)): return {"name": u.name}

def view(t): return {"id": t.id, "title": t.title, "done": t.done}
def owned(id, u, s):
    t = s.get(Task, id)
    if not t or t.user_id != u.id: raise HTTPException(404, "Task not found.")
    return t
@app.get("/api/tasks")
def tasks(u: User = Depends(current), s: Session = Depends(db)):
    return [view(t) for t in s.scalars(select(Task).where(Task.user_id == u.id).order_by(Task.id))]
@app.post("/api/tasks")
def add(d: NewTask, u: User = Depends(current), s: Session = Depends(db)):
    t = Task(user_id=u.id, title=d.title); s.add(t); s.commit(); return view(t)
@app.patch("/api/tasks/{id}")
def update(id: int, d: Done, u: User = Depends(current), s: Session = Depends(db)):
    t = owned(id, u, s); t.done = d.done; s.commit(); return view(t)
@app.delete("/api/tasks/{id}")
def remove(id: int, u: User = Depends(current), s: Session = Depends(db)):
    s.delete(owned(id, u, s)); s.commit(); return {}

from agent import router
from reminders import router as reminder_router
app.include_router(reminder_router)
from account import router as account_router
app.include_router(account_router)
from planner import router as planner_router
app.include_router(planner_router)
from projects import router as project_router
app.include_router(project_router)
from records import router as record_router
app.include_router(record_router)
from resume import router as resume_router
app.include_router(resume_router)
app.include_router(router)

# Serves the built frontend in production, after all API routes
if os.path.isdir("static"):
    from fastapi.staticfiles import StaticFiles
    app.mount("/", StaticFiles(directory="static", html=True))
