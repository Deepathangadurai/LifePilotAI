import os, tempfile
os.environ["DATABASE_URL"] = os.getenv("TEST_DATABASE_URL") or "sqlite:///" + tempfile.mktemp()
from fastapi.testclient import TestClient
from main import app

def account(email):
    c = TestClient(app)
    assert c.post("/api/register", json={"name": "T", "email": email, "password": "password123"}).status_code == 200
    return c

def test_auth_tasks_and_isolation():
    a, b = account("a@example.com"), account("b@example.com")
    id = a.post("/api/tasks", json={"title": "Mine"}).json()["id"]
    assert b.get("/api/tasks").json() == []
    assert b.patch(f"/api/tasks/{id}", json={"done": True}).status_code == 404
    assert b.delete(f"/api/tasks/{id}").status_code == 404
    assert a.patch(f"/api/tasks/{id}", json={"done": True}).json()["done"]
    a.post("/api/logout")
    assert a.get("/api/tasks").status_code == 401
    assert a.post("/api/login", json={"email": "a@example.com", "password": "wrongpass1"}).status_code == 401
