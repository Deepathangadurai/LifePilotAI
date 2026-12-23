from test_api import account
import agent

def test_tools_and_isolation(monkeypatch):
    a, b = account("c@example.com"), account("d@example.com")
    replies = iter([{"content": [
        {"type": "tool_use", "id": "1", "name": "remember", "input": {"text": "Likes mornings"}},
        {"type": "tool_use", "id": "2", "name": "create_reminder", "input": {"text": "Study", "when": "2099-01-01T19:00:00+05:30"}},
        {"type": "tool_use", "id": "3", "name": "complete_task", "input": {"id": 9999}}]},
        {"content": [{"type": "text", "text": "Saved two."}]}])
    monkeypatch.setattr(agent, "ask_model", lambda *_: next(replies))
    r = a.post("/api/chat", json={"messages": [{"role": "user", "content": "hi"}]}).json()
    assert r["actions"] == 2
    mem = a.get("/api/state").json()["memories"][0]["id"]
    assert b.get("/api/state").json()["reminders"] == []
    assert b.delete(f"/api/memories/{mem}").status_code == 404

def test_search_pause_sources_and_calendar(monkeypatch):
    a = account("l@example.com")
    replies = iter([{"stop_reason": "pause_turn", "content": [{"type": "server_tool_use", "id": "s"}]},
        {"content": [{"type": "text", "text": "Found.", "citations": [{"url": "https://example.com", "title": "Ex"}]}]}])
    monkeypatch.setattr(agent, "ask_model", lambda *_: next(replies))
    r = a.post("/api/chat", json={"messages": [{"role": "user", "content": "trends"}]}).json()
    assert "https://example.com" in r["reply"]
    a.post("/api/days/2026-12-05/blocks", json={"start": "09:00", "end": "10:00", "title": "Read"})
    assert a.get("/api/calendar/2026-12").json() == [{"day": "2026-12-05", "text": "09:00 Read"}]
    assert a.get("/api/calendar/2026-11").json() == []

def test_resume(monkeypatch):
    a = account("q@example.com")
    monkeypatch.setattr(agent, "ask_model", lambda *_: {"content": [{"type": "text", "text": "Good."}]})
    assert a.post("/api/resume", content=b"My resume").json() == {"reply": "Good."}
    assert a.post("/api/resume", content=b"x" * 2_000_001).status_code == 413

def test_gemini_adapter_roundtrip(monkeypatch):
    calls = []
    class FakeResp:
        status_code = 200
        def raise_for_status(self): pass
        def json(self):
            if len(calls) == 1:
                return {"candidates": [{"content": {"parts": [{"functionCall": {"name": "create_task", "args": {"title": "Test"}}, "thoughtSignature": "sig1"}]}}]}
            return {"candidates": [{"content": {"parts": [{"text": "Added your task."}]}}]}
    def fake_post(url, **kwargs):
        calls.append((url, kwargs))
        return FakeResp()
    monkeypatch.setenv("AI_API_KEY", "AQ.fake_test_key")
    monkeypatch.setenv("AI_MODEL", "Gemini 3.5 Flash-Lite")
    monkeypatch.delenv("AI_BASE_URL", raising=False)
    monkeypatch.setattr(agent.httpx, "post", fake_post)

    a = account("gem@example.com")
    r = a.post("/api/chat", json={"messages": [{"role": "user", "content": "Add task Test"}]}).json()
    assert r["reply"] == "Added your task."
    assert r["actions"] == 1
    assert "models/gemini-3.5-flash-lite:generateContent" in calls[0][0]
    assert calls[1][1]["json"]["contents"][1]["parts"][0]["thoughtSignature"] == "sig1"
    assert calls[1][1]["json"]["contents"][2]["parts"][0]["functionResponse"]["name"] == "create_task"
