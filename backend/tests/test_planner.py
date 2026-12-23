from test_api import account

def test_schedule_carry_progress_isolation():
    a, b = account("g@example.com"), account("h@example.com")
    url = "/api/days/2026-12-22"
    block = {"start": "09:00", "end": "10:00", "title": "Study"}
    assert a.post(url + "/blocks", json=block).status_code == 200
    assert a.post(url + "/blocks", json={**block, "start": "09:30"}).status_code == 409
    assert a.post(url + "/blocks", json={**block, "end": "08:00"}).status_code == 422
    id = a.get(url).json()["blocks"][0]["id"]
    assert b.patch(f"/api/blocks/{id}", json={"status": "done"}).status_code == 404
    assert b.delete(f"/api/blocks/{id}").status_code == 404
    assert a.post(url + "/carry").json() == {"moved": 1, "left": 0}
    assert a.get(url).json()["today"] == {"done": 0, "total": 1}
    assert len(a.get("/api/days/2026-12-23").json()["blocks"]) == 1
    assert a.post("/api/account/delete", json={"password": "password123"}).status_code == 200
