from datetime import date
from typing import Literal
import bcrypt
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import ForeignKey, String, delete, select
from sqlalchemy.orm import Mapped, mapped_column, Session
from main import Base, User, Login, db, current, digest

router = APIRouter(prefix="/api")

class Record(Base):
    __tablename__ = "records"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    kind: Mapped[str] = mapped_column(String(10))
    title: Mapped[str] = mapped_column(String(200))
    status: Mapped[str] = mapped_column(String(100), default="")
    day: Mapped[str] = mapped_column(String(10), default="")
    notes: Mapped[str] = mapped_column(String(1000), default="")

class RecordIn(BaseModel):
    kind: Literal["job", "content", "earning"]
    title: str = Field(min_length=1, max_length=200)
    status: str = Field(default="", max_length=100)
    day: date | None = None
    notes: str = Field(default="", max_length=1000)
class Settings(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    password: str = Field(default="", max_length=72)
    new_password: str = Field(default="", max_length=72)

def listing(s, uid):
    rows = s.scalars(select(Record).where(Record.user_id == uid).order_by(Record.id))
    return [{k: getattr(r, k) for k in ("id", "kind", "title", "status", "day", "notes")} for r in rows]
def owned(id, u, s):
    r = s.get(Record, id)
    if not r or r.user_id != u.id: raise HTTPException(404, "Not found.")
    return r
def fill(r, d):
    for k, v in d.model_dump().items(): setattr(r, k, str(v or ""))
    return r

@router.get("/records")
def get(u: User = Depends(current), s: Session = Depends(db)): return listing(s, u.id)
@router.post("/records")
def add(d: RecordIn, u: User = Depends(current), s: Session = Depends(db)):
    s.add(fill(Record(user_id=u.id), d)); s.commit(); return {}
@router.put("/records/{id}")
def edit(id: int, d: RecordIn, u: User = Depends(current), s: Session = Depends(db)):
    fill(owned(id, u, s), d); s.commit(); return {}
@router.delete("/records/{id}")
def remove(id: int, u: User = Depends(current), s: Session = Depends(db)):
    s.delete(owned(id, u, s)); s.commit(); return {}
@router.put("/account")
def settings(d: Settings, request: Request, u: User = Depends(current), s: Session = Depends(db)):
    u = s.get(User, u.id)
    if d.new_password:
        old, new = d.password.encode(), d.new_password.encode()
        if len(old) > 72 or not bcrypt.checkpw(old, u.password.encode()): raise HTTPException(403, "Current password is incorrect.")
        if len(d.new_password) < 8 or len(new) > 72: raise HTTPException(422, "Use 8 to 72 characters.")
        u.password = bcrypt.hashpw(new, bcrypt.gensalt()).decode()
        # Sign out every other device
        s.execute(delete(Login).where(Login.user_id == u.id, Login.token != digest(request.cookies.get("sid", ""))))
    u.name = d.name; s.commit(); return {}
