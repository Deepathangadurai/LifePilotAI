from test_api import account
from fastapi.testclient import TestClient
from main import app

def test_delete_and_rate_limit():
    a = account("f@example.com")
    a.post("/api/tasks", json={"title": "x"})
    assert a.post("/api/account/delete", json={"password": "wrongpass1"}).status_code == 403
    assert a.post("/api/account/delete", json={"password": "password123"}).status_code == 200
    assert a.get("/api/me").status_code == 401
    c = TestClient(app)
    codes = [c.post("/api/login", json={"email": "f@example.com", "password": "password123"}).status_code for _ in range(10)]
    assert codes[0] == 401 and codes[-1] == 429
