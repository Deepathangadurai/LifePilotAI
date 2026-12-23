import os, secrets, smtplib, time
from email.message import EmailMessage
import bcrypt
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import ForeignKey, String, delete, select
from sqlalchemy.orm import Mapped, mapped_column, Session
from main import Base, User, Login, Task, db, current, digest
from agent import Profile, Memory, Reminder
from reminders import Alert, PushSub, Delivery
from planner import Block, Review
from projects import Project, Step
from records import Record

router = APIRouter(prefix="/api")

class Reset(Base):
    __tablename__ = "password_resets"
    token: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    expires: Mapped[float]

class Forgot(BaseModel):
    email: EmailStr
class NewPassword(BaseModel):
    token: str = Field(max_length=100)
    password: str = Field(min_length=8, max_length=72)
class Confirm(BaseModel):
    password: str = Field(max_length=72)

def mail(to, link):
    m = EmailMessage()
    m["From"], m["To"], m["Subject"] = os.environ["SMTP_FROM"], to, "Reset your LifePilot password"
    m.set_content(f"Use this link within 30 minutes:\n{link}\n\nIf you did not ask for this, ignore this email.")
    with smtplib.SMTP_SSL(os.environ["SMTP_HOST"], 465, timeout=20) as smtp:
        smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"]); smtp.send_message(m)

@router.post("/forgot")
def forgot(d: Forgot, tasks: BackgroundTasks, s: Session = Depends(db)):
    if not all(os.getenv(n) for n in ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM", "APP_URL")):
        raise HTTPException(503, "Password reset email is not set up yet.")
    u = s.scalar(select(User).where(User.email == d.email.lower()))
    if u:
        token = secrets.token_urlsafe(32)
        s.add(Reset(token=digest(token), user_id=u.id, expires=time.time() + 1800)); s.commit()
        tasks.add_task(mail, u.email, f"{os.environ['APP_URL']}/#reset={token}")
    return {}
@router.post("/reset")
def reset(d: NewPassword, s: Session = Depends(db)):
    row = s.get(Reset, digest(d.token))
    if not row or row.expires < time.time(): raise HTTPException(400, "That reset link has expired.")
    if len(d.password.encode()) > 72: raise HTTPException(422, "Password is too long.")
    uid = row.user_id
    s.get(User, uid).password = bcrypt.hashpw(d.password.encode(), bcrypt.gensalt()).decode()
    for model in (Reset, Login, PushSub): s.execute(delete(model).where(model.user_id == uid))
    s.commit(); return {}
@router.post("/account/delete")
def remove(d: Confirm, res: Response, u: User = Depends(current), s: Session = Depends(db)):
    pw = d.password.encode()
    if len(pw) > 72 or not bcrypt.checkpw(pw, u.password.encode()): raise HTTPException(403, "Password is incorrect.")
    s.execute(delete(Alert).where(Alert.reminder_id.in_(select(Reminder.id).where(Reminder.user_id == u.id))))
    s.execute(delete(Step).where(Step.project_id.in_(select(Project.id).where(Project.user_id == u.id))))
    for model in (Delivery, Record, Project, Reminder, Memory, Profile, PushSub, Task, Login, Reset, Block, Review):
        s.execute(delete(model).where(model.user_id == u.id))
    s.delete(u); s.commit(); res.delete_cookie("sid"); return {}
