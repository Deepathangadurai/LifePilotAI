from test_api import account

def test_projects_private():
    a, b = account("i@example.com"), account("j@example.com")
    assert a.post("/api/projects", json={"area": "career", "name": "Portfolio"}).status_code == 200
    id = a.get("/api/projects").json()[0]["id"]
    assert a.post(f"/api/projects/{id}/steps", json={"title": "Draft"}).status_code == 200
    step = a.get("/api/projects").json()[0]["steps"][0]["id"]
    assert b.patch(f"/api/steps/{step}").status_code == 404
    assert b.delete(f"/api/projects/{id}").status_code == 404
    assert b.get("/api/projects").json() == []
    assert a.post("/api/account/delete", json={"password": "password123"}).status_code == 200

def test_ai_project_tool():
    from sqlalchemy.orm import Session
    from main import engine, User
    from agent import run_tool
    a = account("k@example.com")
    with Session(engine) as s:
        u = s.query(User).filter_by(email="k@example.com").one()
        assert run_tool("create_project", {"area": "blog", "title": "My blog"}, u, s).startswith("Saved")
    assert a.get("/api/projects").json()[0]["name"] == "My blog"
