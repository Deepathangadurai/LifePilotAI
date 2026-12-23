from datetime import date
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import ForeignKey, String, delete, select
from sqlalchemy.orm import Mapped, mapped_column, Session
from main import Base, User, db, current

router = APIRouter(prefix="/api")
Area = Literal["project", "career", "content", "earning", "blog"]

class Project(Base):
    __tablename__ = "projects"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    area: Mapped[str] = mapped_column(String(10))
    name: Mapped[str] = mapped_column(String(200))
    notes: Mapped[str] = mapped_column(String(4000), default="")
    deadline: Mapped[str] = mapped_column(String(10), default="")
class Step(Base):
    __tablename__ = "steps"
    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    done: Mapped[bool] = mapped_column(default=False)

class ProjectIn(BaseModel):
    area: Area
    name: str = Field(min_length=1, max_length=200)
    notes: str = Field(default="", max_length=4000)
    deadline: date | None = None
class StepIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)

def owned(s, uid, id):
    p = s.get(Project, id)
    if not p or p.user_id != uid: raise ValueError("Project not found")
    return p
def check(s, u, id):
    try: return owned(s, u.id, id)
    except ValueError: raise HTTPException(404, "Not found.")
def create_project(s, uid, data):
    d = ProjectIn(**data)
    p = Project(user_id=uid, area=d.area, name=d.name, notes=d.notes, deadline=str(d.deadline or ""))
    s.add(p); s.flush(); return p.id
def add_step(s, uid, project_id, title):
    owned(s, uid, int(project_id))
    s.add(Step(project_id=int(project_id), title=StepIn(title=title).title))
def listing(s, uid):
    return [{"id": p.id, "area": p.area, "name": p.name, "notes": p.notes, "deadline": p.deadline,
             "steps": [{"id": x.id, "title": x.title, "done": x.done} for x in s.scalars(select(Step).where(Step.project_id == p.id).order_by(Step.id))]}
            for p in s.scalars(select(Project).where(Project.user_id == uid).order_by(Project.id))]

@router.get("/projects")
def get(u: User = Depends(current), s: Session = Depends(db)): return listing(s, u.id)
@router.post("/projects")
def create(d: ProjectIn, u: User = Depends(current), s: Session = Depends(db)):
    create_project(s, u.id, d.model_dump()); s.commit(); return {}
@router.put("/projects/{id}")
def edit(id: int, d: ProjectIn, u: User = Depends(current), s: Session = Depends(db)):
    p = check(s, u, id)
    p.area, p.name, p.notes, p.deadline = d.area, d.name, d.notes, str(d.deadline or "")
    s.commit(); return {}
@router.delete("/projects/{id}")
def remove(id: int, u: User = Depends(current), s: Session = Depends(db)):
    p = check(s, u, id)
    s.execute(delete(Step).where(Step.project_id == id)); s.delete(p); s.commit(); return {}
@router.post("/projects/{id}/steps")
def step(id: int, d: StepIn, u: User = Depends(current), s: Session = Depends(db)):
    check(s, u, id); add_step(s, u.id, id, d.title); s.commit(); return {}
@router.patch("/steps/{id}")
def toggle(id: int, u: User = Depends(current), s: Session = Depends(db)):
    x = s.get(Step, id)
    if not x: raise HTTPException(404, "Not found.")
    check(s, u, x.project_id); x.done = not x.done; s.commit(); return {}
