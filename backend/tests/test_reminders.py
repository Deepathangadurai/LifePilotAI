import time
from sqlalchemy.orm import Session
from test_api import account
from main import engine
from agent import Reminder
import reminders

def test_delivery_once_and_repeat(monkeypatch):
    a = account("e@example.com")
    keys = {"p256dh": "x", "auth": "y"}
    assert a.post("/api/push/subscribe", json={"endpoint": "https://localhost/x", "keys": keys}).status_code == 422
    assert a.post("/api/push/subscribe", json={"endpoint": "https://fcm.googleapis.com/x", "keys": keys}).status_code == 200
    for text, repeat in (("once", "none"), ("daily", "daily")):
        assert a.post("/api/reminders", json={"text": text, "repeat": repeat, "when": "2099-01-01T10:00:00+00:00"}).status_code == 200
    with Session(engine) as s:
        for r in a.get("/api/state").json()["reminders"]: s.get(Reminder, r["id"]).due = time.time() - 5
        s.commit()
    sent = []
    monkeypatch.setattr(reminders, "send", lambda sub, text: sent.append(text))
    reminders.tick(); reminders.tick()
    assert sorted(sent) == ["daily", "once"]
    due = {r["text"]: r["due"] for r in a.get("/api/state").json()["reminders"]}
    assert due["daily"] > time.time() > due["once"]

def test_edit_monthly_and_memory_isolation():
    from datetime import datetime
    assert reminders.advance(datetime(2027, 2, 28), "month:31") == datetime(2027, 3, 31)
    assert reminders.advance(datetime(2027, 1, 1), "every:3") == datetime(2027, 1, 4)
    a, b = account("o@example.com"), account("p@example.com")
    body = {"text": "Rent", "repeat": "monthly", "priority": "high", "when": "2099-01-31T10:00:00+00:00"}
    assert a.post("/api/reminders", json=body).status_code == 200
    r = a.get("/api/state").json()["reminders"][0]
    assert (r["repeat"], r["priority"]) == ("monthly", "high")
    assert b.put(f"/api/reminders/{r['id']}", json=body).status_code == 404
    assert a.put(f"/api/reminders/{r['id']}", json={**body, "repeat": "every:0"}).status_code == 422
    assert a.put("/api/memories/9999", json={"text": "x"}).status_code == 404
    assert a.get("/api/notifications").json() == []
