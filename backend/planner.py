from datetime import date, timedelta
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import ForeignKey, String, select
from sqlalchemy.orm import Mapped, mapped_column, Session
from main import Base, User, db, current

router = APIRouter(prefix="/api")

class Block(Base):
    __tablename__ = "blocks"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    day: Mapped[str] = mapped_column(String(10), index=True)
    start: Mapped[str] = mapped_column(String(5))
    end: Mapped[str] = mapped_column(String(5))
    title: Mapped[str] = mapped_column(String(200))
    priority: Mapped[str] = mapped_column(String(6))
    status: Mapped[str] = mapped_column(String(7), default="planned")
class Review(Base):
    __tablename__ = "reviews"
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    day: Mapped[str] = mapped_column(String(10), primary_key=True)
    notes: Mapped[str] = mapped_column(String(2000))

TIME = r"^([01]\d|2[0-3]):[0-5]\d$"
class BlockIn(BaseModel):
    start: str = Field(pattern=TIME)
    end: str = Field(pattern=TIME)
    title: str = Field(min_length=1, max_length=200)
    priority: Literal["high", "medium", "low"] = "medium"
    @model_validator(mode="after")
    def order(self):
        if self.end <= self.start: raise ValueError("End must be after start")
        return self
class Status(BaseModel):
    status: Literal["planned", "done", "skipped"]
class Notes(BaseModel):
    notes: str = Field(max_length=2000)

def on(s, uid, day):
    return list(s.scalars(select(Block).where(Block.user_id == uid, Block.day == str(day)).order_by(Block.start)))
def clash(a, others):
    return any(a.start < o.end and o.start < a.end for o in others)
def owned(id, u, s):
    b = s.get(Block, id)
    if not b or b.user_id != u.id: raise HTTPException(404, "Not found.")
    return b
def view(b): return {k: getattr(b, k) for k in ("id", "start", "end", "title", "priority", "status")}

def set_schedule(s, uid, day, blocks):
    """Replace the unfinished part of a day. Validates everything before changing anything."""
    day = date.fromisoformat(day)
    new = [BlockIn(**b) for b in blocks][:30]
    old = on(s, uid, day)
    kept = [b for b in old if b.status != "planned"]
    for i, b in enumerate(new):
        if clash(b, kept + new[:i]): raise ValueError("Blocks overlap")
    for b in old:
        if b.status == "planned": s.delete(b)
    for b in new: s.add(Block(user_id=uid, day=str(day), **b.model_dump()))

@router.get("/days/{day}")
def get_day(day: date, u: User = Depends(current), s: Session = Depends(db)):
    def progress(n):
        rows = s.scalars(select(Block).where(Block.user_id == u.id, Block.day > str(day - timedelta(days=n)), Block.day <= str(day))).all()
        return {"done": sum(b.status == "done" for b in rows), "total": len(rows)}
    r = s.get(Review, (u.id, str(day)))
    return {"blocks": [view(b) for b in on(s, u.id, day)], "notes": r.notes if r else "",
            "today": progress(1), "week": progress(7), "month": progress(30)}
@router.post("/days/{day}/blocks")
def add(day: date, d: BlockIn, u: User = Depends(current), s: Session = Depends(db)):
    if clash(d, on(s, u.id, day)): raise HTTPException(409, "That overlaps another activity.")
    s.add(Block(user_id=u.id, day=str(day), **d.model_dump())); s.commit(); return {}
@router.put("/blocks/{id}")
def edit(id: int, d: BlockIn, u: User = Depends(current), s: Session = Depends(db)):
    b = owned(id, u, s)
    if clash(d, [o for o in on(s, u.id, b.day) if o.id != id]): raise HTTPException(409, "That overlaps another activity.")
    for k, v in d.model_dump().items(): setattr(b, k, v)
    s.commit(); return {}
@router.patch("/blocks/{id}")
def mark(id: int, d: Status, u: User = Depends(current), s: Session = Depends(db)):
    owned(id, u, s).status = d.status; s.commit(); return {}
@router.delete("/blocks/{id}")
def remove(id: int, u: User = Depends(current), s: Session = Depends(db)):
    s.delete(owned(id, u, s)); s.commit(); return {}
@router.post("/days/{day}/carry")
def carry(day: date, u: User = Depends(current), s: Session = Depends(db)):
    target = day + timedelta(days=1)
    taken, moved, left = on(s, u.id, target), 0, 0
    for b in on(s, u.id, day):
        if b.status != "planned": continue
        if clash(b, taken): left += 1; continue
        # The original stays as skipped so that day's progress stays honest
        copy = Block(user_id=u.id, day=str(target), start=b.start, end=b.end, title=b.title, priority=b.priority, status="planned")
        s.add(copy); taken.append(copy); b.status = "skipped"; moved += 1
    s.commit(); return {"moved": moved, "left": left}
@router.put("/days/{day}/review")
def review(day: date, d: Notes, u: User = Depends(current), s: Session = Depends(db)):
    s.merge(Review(user_id=u.id, day=str(day), notes=d.notes)); s.commit(); return {}

@router.get("/calendar/{month}")
def calendar(month: str, u: User = Depends(current), s: Session = Depends(db)):
    rows = s.scalars(select(Block).where(Block.user_id == u.id, Block.day.startswith(month[:7] + "-", autoescape=True)).order_by(Block.day, Block.start))
    return [{"day": b.day, "text": f"{b.start} {b.title}"} for b in rows]
