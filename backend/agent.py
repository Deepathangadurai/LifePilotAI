import logging, os
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import ForeignKey, String, select
from sqlalchemy.orm import Mapped, mapped_column, Session
from main import Base, Task, User, db, current

log = logging.getLogger("lifepilot.agent")
router = APIRouter(prefix="/api")

class Profile(Base):
    __tablename__ = "profiles"
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    about: Mapped[str] = mapped_column(String(2000), default="")
    timezone: Mapped[str] = mapped_column(String(60), default="UTC")
class Memory(Base):
    __tablename__ = "memories"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    text: Mapped[str] = mapped_column(String(500))
class Reminder(Base):
    __tablename__ = "reminders"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    text: Mapped[str] = mapped_column(String(200))
    due: Mapped[float]

def mine(s, model, u):
    return list(s.scalars(select(model).where(model.user_id == u.id).order_by(model.id)))

def details(s, id):
    from reminders import Alert
    a = s.get(Alert, id)
    if not a: return {"repeat": "none", "priority": "normal"}
    return {"repeat": "monthly" if a.repeat.startswith("month:") else a.repeat, "priority": a.priority}

class ProfileIn(BaseModel):
    about: str = Field(max_length=2000)
    timezone: str = Field(max_length=60)

@router.get("/state")
def state(u: User = Depends(current), s: Session = Depends(db)):
    p = s.get(Profile, u.id)
    return {"about": p.about if p else "",
            "memories": [{"id": m.id, "text": m.text} for m in mine(s, Memory, u)],
            "reminders": [{"id": r.id, "text": r.text, "due": r.due, **details(s, r.id)} for r in mine(s, Reminder, u)]}
@router.put("/profile")
def save(d: ProfileIn, u: User = Depends(current), s: Session = Depends(db)):
    try: ZoneInfo(d.timezone)
    except Exception: raise HTTPException(422, "Unknown timezone.")
    s.merge(Profile(user_id=u.id, **d.model_dump())); s.commit(); return {}
class MemoryIn(BaseModel):
    text: str = Field(min_length=1, max_length=500)

@router.put("/memories/{id}")
def correct(id: int, d: MemoryIn, u: User = Depends(current), s: Session = Depends(db)):
    m = s.get(Memory, id)
    if not m or m.user_id != u.id: raise HTTPException(404, "Not found.")
    m.text = d.text; s.commit(); return {}
@router.delete("/{kind}/{id}")
def forget(kind: str, id: int, u: User = Depends(current), s: Session = Depends(db)):
    model = {"memories": Memory, "reminders": Reminder}.get(kind)
    row = s.get(model, id) if model else None
    if not row or row.user_id != u.id: raise HTTPException(404, "Not found.")
    if kind == "reminders":
        from reminders import Alert
        a = s.get(Alert, id)
        if a: s.delete(a)
    s.delete(row); s.commit(); return {}

def tool(name, desc, **props):
    return {"name": name, "description": desc, "input_schema": {"type": "object", "properties": props, "required": list(props)}}
STR, INT = {"type": "string"}, {"type": "integer"}
TOOLS = [tool("create_task", "Add a task", title=STR),
         tool("complete_task", "Mark a task done", id=INT),
         tool("create_reminder", "Set a reminder", text=STR, repeat={"type": "string", "description": "none, daily, weekly, monthly or every:N for every N days"}, when={"type": "string", "description": "ISO 8601 with UTC offset"}),
         tool("set_schedule", "Replace the unfinished activities for one day. Include every activity to keep.", day={"type": "string", "description": "YYYY-MM-DD"},
              blocks={"type": "array", "items": {"type": "object", "properties": {"start": STR, "end": STR, "title": STR, "priority": {"type": "string", "enum": ["high", "medium", "low"]}}, "required": ["start", "end", "title"]}}),
         tool("create_project", "Create a goal or project", area={"type": "string", "enum": ["project", "career", "content", "earning", "blog"]}, title=STR),
         tool("add_step", "Add a next step to a project", project_id=INT, title=STR),
         tool("remember", "Save a lasting fact, only when the user asks", text=STR)]

def run_tool(name, a, u, s):
    if name == "create_task":
        s.add(Task(user_id=u.id, title=str(a["title"])[:200]))
    elif name == "complete_task":
        t = s.get(Task, int(a["id"]))
        if not t or t.user_id != u.id: raise ValueError("Task not found")
        t.done = True
    elif name == "create_reminder":
        when = datetime.fromisoformat(a["when"])
        if not when.tzinfo or when <= datetime.now(timezone.utc): raise ValueError("Time must be in the future with an offset")
        from reminders import Alert, stored
        repeat_as = stored(s, u.id, a.get("repeat", "none"), when)
        r = Reminder(user_id=u.id, text=str(a["text"])[:200], due=when.timestamp())
        s.add(r); s.flush()
        s.merge(Alert(reminder_id=r.id, repeat=repeat_as, priority=a.get("priority", "normal"), sent_for=0, attempts=0))
    elif name == "set_schedule":
        from planner import set_schedule
        set_schedule(s, u.id, a["day"], a["blocks"])
    elif name == "create_project":
        from projects import create_project
        pid = create_project(s, u.id, {"area": a["area"], "name": a["title"]}); s.commit()
        return f"Saved. Project id {pid}"
    elif name == "add_step":
        from projects import add_step
        add_step(s, u.id, a["project_id"], a["title"])
    elif name == "remember":
        s.add(Memory(user_id=u.id, text=str(a["text"])[:500]))
    else: raise ValueError("Unknown tool")
    s.commit()
    return "Saved"

def _gemini_schema(node):
    if isinstance(node, dict):
        out = {}
        for k, v in node.items():
            out[k] = v.upper() if k == "type" and isinstance(v, str) else _gemini_schema(v)
        return out
    if isinstance(node, list):
        return [_gemini_schema(x) for x in node]
    return node

def _to_gemini_contents(messages):
    call_names: dict[str, str] = {}
    contents = []
    for m in messages:
        role = "model" if m["role"] == "assistant" else "user"
        c = m["content"]
        if isinstance(c, str):
            parts = [{"text": c}]
        else:
            parts = []
            for b in c:
                t = b.get("type")
                if t == "text" and b.get("text"):
                    parts.append({"text": b["text"]})
                elif t == "tool_use":
                    call_names[b["id"]] = b["name"]
                    part = {"functionCall": {"name": b["name"], "args": b.get("input") or {}}}
                    if b.get("thought_signature"):
                        part["thoughtSignature"] = b["thought_signature"]
                    parts.append(part)
                elif t == "tool_result":
                    fn = call_names.get(b.get("tool_use_id", ""), "tool")
                    parts.append({"functionResponse": {"name": fn, "response": {"result": str(b.get("content", "")), "is_error": bool(b.get("is_error"))}}})
        if parts:
            contents.append({"role": role, "parts": parts})
    return contents

def _ask_gemini(key: str, model: str, system: str, messages: list):
    slug = (model or "gemini-2.5-flash").strip().lower().replace(" ", "-")
    decls = [
        {"name": t["name"], "description": t["description"], "parameters": _gemini_schema(t["input_schema"])}
        for t in TOOLS
    ]
    payload = {
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": _to_gemini_contents(messages),
        "tools": [{"functionDeclarations": decls}],
        "generationConfig": {"maxOutputTokens": 1500},
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{slug}:generateContent"
    r = httpx.post(url, timeout=45, headers={"x-goog-api-key": key}, json=payload)
    if key.startswith("AQ.") and r.status_code in (401, 403):
        vertex_url = f"https://aiplatform.googleapis.com/v1/publishers/google/models/{slug}:generateContent"
        r = httpx.post(vertex_url, timeout=45, headers={"x-goog-api-key": key}, json=payload)
    r.raise_for_status()
    data = r.json()
    parts = ((data.get("candidates") or [{}])[0].get("content") or {}).get("parts") or []
    out_blocks = []
    for idx, p in enumerate(parts):
        if "text" in p and not p.get("thought"):
            out_blocks.append({"type": "text", "text": p["text"]})
        elif "functionCall" in p:
            fc = p["functionCall"]
            block = {
                "type": "tool_use",
                "id": f"call_{idx}_{fc.get('name', 'tool')}",
                "name": fc["name"],
                "input": fc.get("args") or {},
            }
            if p.get("thoughtSignature"):
                block["thought_signature"] = p["thoughtSignature"]
            out_blocks.append(block)
    return {"content": out_blocks or [{"type": "text", "text": "Done."}]}

def ask_model(system, messages):
    # Supports Anthropic, Ollama/Anthropic-compatible (AI_BASE_URL), Google AI Studio (AIza/AQ.), and Vertex Express Mode (AQ.)
    base = os.getenv("AI_BASE_URL")
    key = os.getenv("AI_API_KEY") or ("local" if base else None)
    if not key: raise HTTPException(503, "The assistant is not set up yet. Add AI_API_KEY on the server.")
    model = os.getenv("AI_MODEL", "").strip()
    try:
        if not base and (key.startswith("AQ.") or key.startswith("AIza")):
            return _ask_gemini(key, model or "gemini-2.5-flash", system, messages)
        r = httpx.post(f"{base or 'https://api.anthropic.com'}/v1/messages", timeout=180 if base else 45,
            headers={"x-api-key": key, "anthropic-version": "2023-06-01"},
            json={"model": model or "claude-sonnet-5-6", "max_tokens": 1500, "system": system,
                  "tools": TOOLS + ([] if base else [{"type": "web_search_20250305", "name": "web_search", "max_uses": 3}]),
                  "messages": messages})
        r.raise_for_status()
        return r.json()
    except httpx.HTTPStatusError as exc:
        detail = exc.response.text[:300]
        log.warning("AI provider returned %s: %s", exc.response.status_code, detail)
        raise HTTPException(502, f"The assistant could not reply (provider error {exc.response.status_code}). Check AI_API_KEY and AI_MODEL.")
    except httpx.HTTPError as exc:
        log.warning("AI provider request failed: %s", exc)
        raise HTTPException(502, "The assistant could not reach the AI provider. Try again.")

class Msg(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(min_length=1, max_length=4000)
class Chat(BaseModel):
    messages: list[Msg] = Field(min_length=1, max_length=11)

@router.post("/chat")
def chat(d: Chat, u: User = Depends(current), s: Session = Depends(db)):
    p = s.get(Profile, u.id)
    now = datetime.now(ZoneInfo(p.timezone if p else "UTC"))
    from planner import on, view, Review
    days = [now.date(), now.date() + timedelta(days=1)]
    plan = {str(x): [view(b) for b in on(s, u.id, x)] for x in days}
    review = s.get(Review, (u.id, str(now.date())))
    from projects import listing
    from records import listing as records
    system = (("Web search is unavailable now. " if os.getenv("AI_BASE_URL") else "") + "You are LifePilot, a practical personal planning assistant. Plan realistically and lighten the load when the user is tired. "
        "Never claim an action succeeded unless its tool returned a result starting with Saved. Use web search for current trends, keywords or opportunities. Never invent figures, and label your own suggestions as suggestions. "
        f"Phone notifications arrive only if the user turned them on and the server worker is running; mention this.\nNow: {now.isoformat()}\nName: {u.name}\n"
        f"About: {p.about if p else ''}\nMemories: {[m.text for m in mine(s, Memory, u)][-50:]}\n"
        f"Schedule: {plan}\nToday's review: {review.notes if review else ''}\n"
        f"Projects: {listing(s, u.id)}\n"[:6000] + "Never guarantee earnings; warn about scams.\n"
        f"Tracked records: {records(s, u.id)}"[:4000] + "\n"
        f"Tasks: {[(t.id, t.title, t.done) for t in mine(s, Task, u)][-100:]}")
    messages = [m.model_dump() for m in d.messages]
    actions = 0
    sources: dict[str, str] = {}
    for _ in range(5):
        out = ask_model(system, messages)
        for b in out["content"]:
            for c in b.get("citations") or []:
                if c.get("url"): sources[c["url"]] = c.get("title") or c["url"]
        if out.get("stop_reason") == "pause_turn":
            messages.append({"role": "assistant", "content": out["content"]}); continue
        calls = [b for b in out["content"] if b["type"] == "tool_use"]
        if not calls:
            reply = "".join(b.get("text", "") for b in out["content"]) or "Done."
            if sources: reply = reply[:3000] + "\n\nWeb sources:\n" + "\n".join(f"{t}: {url}" for url, t in list(sources.items())[:5])
            return {"reply": reply, "actions": actions}
        results = []
        for c in calls:
            try: text, bad = run_tool(c["name"], c["input"], u, s), False; actions += 1
            except (KeyError, ValueError, TypeError) as e: text, bad = str(e), True
            results.append({"type": "tool_result", "tool_use_id": c["id"], "content": text, "is_error": bad})
        messages += [{"role": "assistant", "content": out["content"]}, {"role": "user", "content": results}]
    return {"reply": "I stopped after several steps. Check your lists.", "actions": actions}
