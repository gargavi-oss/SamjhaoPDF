"""Accounts, and who can see what."""
from fastapi.testclient import TestClient

from app.domain.errors import AIRateLimited

from .conftest import ask, read_stream, upload

QUESTION = {"question": "How long is the pump warranty?"}


def test_users_only_reach_their_own_pdfs(world, log_in):
    asha, ben = log_in("asha"), log_in("ben")
    upload(asha, "The pump warranty is 18 months.")
    world.read_all()
    assert ask(asha, QUESTION["question"], 1)["basis"] == "pdf"

    assert ben.get("/api/documents").json() == []
    assert ben.get("/api/documents/1/messages").status_code == 404
    assert ben.post("/api/documents/1/messages", json=QUESTION).status_code == 404
    assert ben.post("/api/documents/1/retry").status_code == 404
    assert ben.delete("/api/documents/1").status_code == 404
    assert ben.get("/api/documents/1/lessons/en").status_code == 404
    assert ben.post("/api/documents/1/lessons/en").status_code == 404
    assert ask(ben, QUESTION["question"])["basis"] == "general"
    assert len(ben.get("/api/library/messages").json()) == 2
    assert asha.get("/api/library/messages").json() == []


def test_everything_but_logging_in_needs_an_account(world, log_in):
    stranger = TestClient(log_in("asha").app)
    for method, path in [
        ("GET", "/api/documents"),
        ("DELETE", "/api/documents/1"),
        ("GET", "/api/documents/1/messages"),
        ("GET", "/api/library/messages"),
        ("PUT", "/api/account/name"),
        ("GET", "/api/account/usage"),
        ("POST", "/api/account/delete"),
        ("GET", "/api/documents/1/lessons/en"),
        ("POST", "/api/documents/1/lessons/en"),
    ]:
        assert stranger.request(method, path, json={"name": "x"}).status_code == 401
    assert stranger.get("/api/auth/session").json()["user"] is None


def test_logging_in_and_out(log_in):
    asha = log_in("asha")
    assert asha.get("/api/auth/session").json()["user"] == {
        "id": 1,
        "email": "asha@example.com",
        "name": "asha",
        "has_password": True,
        "has_google": False,
    }
    asha.post("/api/auth/logout")
    assert asha.get("/api/documents").status_code == 401
    login = {"email": "ASHA@example.com", "password": "wrong"}
    assert [asha.post("/api/auth/login", json=login).status_code for _ in range(4)] == [401, 401, 401, 429]


def test_google_never_takes_over_a_password_account(log_in):
    asha = log_in("asha")
    stranger = TestClient(asha.app)
    credential = {"credential": "g1 asha@example.com"}
    assert stranger.post("/api/auth/google", json=credential).status_code == 409
    assert asha.put("/api/account/google", json=credential).json()["has_google"] is True
    assert stranger.post("/api/auth/google", json=credential).json()["id"] == 1


def test_changing_the_password_logs_out_other_browsers(log_in):
    asha = log_in("asha")
    other = TestClient(asha.app)
    other.post("/api/auth/login", json={"email": "asha@example.com", "password": "correct horse"})
    change = {"current_password": "correct horse", "new_password": "battery staple"}
    assert asha.put("/api/account/password", json=change).status_code == 200
    assert asha.get("/api/documents").status_code == 200
    assert other.get("/api/documents").status_code == 401


def test_uploads_are_checked(world, log_in):
    asha = log_in("asha")
    assert asha.post("/api/documents", files={"file": ("a.pdf", b"hello")}).status_code == 400
    assert upload(asha, "x" * (1024 * 1024 + 1)).status_code == 413
    assert upload(asha, "One.").status_code == 201
    assert upload(asha, "One.").status_code == 409
    waiting = asha.post("/api/documents/1/messages", json=QUESTION)
    assert (waiting.status_code, waiting.json()["detail"][:27]) == (409, "This PDF is still being rea")


def test_limits(world, log_in):
    asha, ben = log_in("asha"), log_in("ben")
    assert [upload(asha, f"{i} pump.").status_code for i in range(4)] == [201, 201, 201, 429]
    for _ in range(5):
        ask(asha, "the pump")
    assert asha.post("/api/library/messages", json=QUESTION).status_code == 429
    assert asha.get("/api/account/usage").json() == {
        "pdfs": 3,
        "pdf_limit": 3,
        "questions_today": 5,
        "questions_per_day": 5,
    }
    assert ask(ben, "the pump")["basis"] == "general"


def test_a_question_without_an_answer_is_not_counted(world, log_in):
    asha = log_in("asha")
    upload(asha, "The pump warranty is 18 months.")
    world.read_all()
    world.ai.chat_errors = [AIRateLimited("The AI is busy.")]
    line = read_stream(asha.post("/api/library/messages", json=QUESTION))
    assert line == {"type": "error", "detail": "The AI is busy."}
    assert asha.get("/api/account/usage").json()["questions_today"] == 0
    assert asha.get("/api/library/messages").json() == []


def test_deleting_the_account_needs_the_password(log_in):
    asha = log_in("asha")
    assert asha.post("/api/account/delete", json={"password": "wrong"}).status_code == 400
    assert asha.post("/api/account/delete", json={"password": "correct horse"}).status_code == 204
    assert asha.get("/api/auth/session").json()["user"] is None
