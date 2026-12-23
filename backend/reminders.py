import calendar, json, os, re, time
from datetime import datetime, timedelta, timezone
from typing import Literal
REPEAT = r"^(none|daily|weekly|monthly|every:[1-9]\d{0,2})$"
from urllib.parse import urlparse
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from pywebpush import webpush, WebPushException
from requests import RequestException
from sqlalchemy import ForeignKey, String, Text, select
from sqlalchemy.orm import Mapped, mapped_column, Session
from main import Base, User, db, current, engine
from agent import Reminder, Profile, run_tool

router = APIRouter(prefix="/api")

class Alert(Base):
    __tablename__ = "alerts"
    reminder_id: Mapped[int] = mapped_column(primary_key=True)
    repeat: Mapped[str] = mapped_column(String(10), default="none")
    sent_for: Mapped[float] = mapped_column(default=0)
    attempts: Mapped[int] = mapped_column(default=0)
    priority: Mapped[str] = mapped_column(String(6), default="normal", server_default="normal")
class Delivery(Base):
    __tablename__ = "deliveries"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    text: Mapped[str] = mapped_column(String(200))
    at: Mapped[float]
    ok: Mapped[bool]

def advance(when, repeat):
    if repeat.startswith("month:"):
        y, m = (when.year + 1, 1) if when.month == 12 else (when.year, when.month + 1)
        return when.replace(year=y, month=m, day=min(int(repeat[6:]), calendar.monthrange(y, m)[1]))
    days = {"daily": 1, "weekly": 7}.get(repeat) or int(repeat.split(":")[1])
    return when + timedelta(days=days)

def stored(s, uid, repeat, when):
    """Validates a repeat choice. Monthly keeps its original day of the month."""
    if not re.fullmatch(REPEAT, repeat): raise ValueError("Bad repeat")
    if repeat != "monthly": return repeat
    p = s.get(Profile, uid)
    return f"month:{when.astimezone(ZoneInfo(p.timezone if p else 'UTC')).day}"
class PushSub(Base):
    __tablename__ = "push_subscriptions"
    endpoint: Mapped[str] = mapped_column(String(600), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    data: Mapped[str] = mapped_column(Text)

class NewReminder(BaseModel):
    text: str = Field(min_length=1, max_length=200)
    when: str
    repeat: str = Field(default="none", pattern=REPEAT)
    priority: Literal["low", "normal", "high"] = "normal"
class Subscription(BaseModel):
    endpoint: str = Field(max_length=600)
    keys: dict[str, str]

@router.post("/reminders")
def create(d: NewReminder, u: User = Depends(current), s: Session = Depends(db)):
    try: run_tool("create_reminder", d.model_dump(), u, s)
    except ValueError: raise HTTPException(422, "Choose a time in the future.")
    return {}
@router.put("/reminders/{id}")
def edit(id: int, d: NewReminder, u: User = Depends(current), s: Session = Depends(db)):
    r = s.get(Reminder, id)
    if not r or r.user_id != u.id: raise HTTPException(404, "Not found.")
    try: when = datetime.fromisoformat(d.when)
    except ValueError: raise HTTPException(422, "Bad date.")
    if not when.tzinfo or when <= datetime.now(timezone.utc): raise HTTPException(422, "Choose a time in the future.")
    r.text, r.due = d.text, when.timestamp()
    s.merge(Alert(reminder_id=id, repeat=stored(s, u.id, d.repeat, when), priority=d.priority, sent_for=0, attempts=0))
    s.commit(); return {}
@router.get("/notifications")
def history(u: User = Depends(current), s: Session = Depends(db)):
    rows = s.scalars(select(Delivery).where(Delivery.user_id == u.id).order_by(Delivery.id.desc()).limit(50))
    return [{"id": x.id, "text": x.text, "at": x.at, "ok": x.ok} for x in rows]
@router.post("/reminders/{id}/snooze")
def snooze(id: int, u: User = Depends(current), s: Session = Depends(db)):
    r = s.get(Reminder, id)
    if not r or r.user_id != u.id: raise HTTPException(404, "Not found.")
    a = s.get(Alert, id)
    if a and a.repeat != "none": raise HTTPException(422, "Repeating reminders cannot be snoozed.")
    r.due = time.time() + 600
    if a: a.attempts = 0
    s.commit(); return {}
@router.get("/push/key")
def key(): return {"key": os.getenv("VAPID_PUBLIC_KEY", "")}
@router.post("/push/subscribe")
def subscribe(d: Subscription, u: User = Depends(current), s: Session = Depends(db)):
    url = urlparse(d.endpoint)
    host = url.hostname or ""
    allowed = host in ("fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com") or host.endswith(".notify.windows.com")
    if url.scheme != "https" or not allowed: raise HTTPException(422, "Unsupported push service.")
    s.merge(PushSub(endpoint=d.endpoint, user_id=u.id, data=d.model_dump_json())); s.commit(); return {}

def send(sub, text):
    webpush(json.loads(sub.data), json.dumps({"body": text}), vapid_private_key=os.environ["VAPID_PRIVATE_KEY"],
            vapid_claims={"sub": os.environ["VAPID_SUBJECT"]}, ttl=86400, timeout=10)

def tick():
    now = time.time()
    with Session(engine) as s:
        for r in s.scalars(select(Reminder).where(Reminder.due <= now)).all():
            a = s.get(Alert, r.id)
            if not a:
                a = Alert(reminder_id=r.id, repeat="none", sent_for=0, attempts=0); s.add(a)
            if a.sent_for == r.due: continue
            sent = False
            if now - r.due < 86400 and a.attempts < 5:
                subs = s.scalars(select(PushSub).where(PushSub.user_id == r.user_id)).all()
                failed = False
                for sub in subs:
                    try: send(sub, ("High priority: " if a.priority == "high" else "") + r.text); sent = True
                    except WebPushException as e:
                        if e.response is not None and e.response.status_code in (404, 410): s.delete(sub)
                        else: failed = True
                    except RequestException: failed = True
                if failed and not sent: a.attempts += 1
                if sent or (failed and a.attempts == 5): s.add(Delivery(user_id=r.user_id, text=r.text, at=now, ok=sent))
            if sent: a.sent_for = r.due
            # Repeating reminders move on once sent, out of retries, or an hour late
            if a.repeat != "none" and (sent or a.attempts >= 5 or now - r.due > 3600):
                p = s.get(Profile, r.user_id)
                when = datetime.fromtimestamp(r.due, ZoneInfo(p.timezone if p else "UTC"))
                while when.timestamp() <= now: when = advance(when, a.repeat)
                r.due, a.attempts = when.timestamp(), 0
            s.commit()
