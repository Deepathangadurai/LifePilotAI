from test_api import account

def test_records_and_settings():
    a, b = account("m@example.com"), account("n@example.com")
    body = {"kind": "job", "title": "Intern", "status": "Applied"}
    assert a.post("/api/records", json=body).status_code == 200
    id = a.get("/api/records").json()[0]["id"]
    assert b.put(f"/api/records/{id}", json=body).status_code == 404
    assert b.delete(f"/api/records/{id}").status_code == 404
    change = {"name": "New", "password": "wrongpass1", "new_password": "password456"}
    assert a.put("/api/account", json=change).status_code == 403
    assert a.put("/api/account", json={**change, "password": "password123"}).status_code == 200
    assert a.get("/api/me").json() == {"name": "New"}
    assert a.post("/api/account/delete", json={"password": "password456"}).status_code == 200
