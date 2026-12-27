import json

import pytest
from fastapi.testclient import TestClient

from app.factory import create_app

from .fakes import World


@pytest.fixture
def world():
    return World()


@pytest.fixture
def log_in(world):
    """log_in("asha") signs up a new user and returns their browser."""
    app = create_app(world.container)

    def sign_up(name: str) -> TestClient:
        browser = TestClient(app)
        account = {"name": name, "email": f"{name}@example.com", "password": "correct horse"}
        assert browser.post("/api/auth/signup", json=account).status_code == 201
        return browser

    return sign_up


def upload(browser, text: str, name: str = "manual.pdf"):
    return browser.post("/api/documents", files={"file": (name, b"%PDF" + text.encode())})


def read_stream(response) -> dict:
    """The last line of an answer: the saved result, or an error."""
    assert response.status_code == 200, response.text
    return json.loads(response.text.splitlines()[-1])


def ask(browser, question: str, document_id: int | None = None) -> dict:
    path = f"/api/documents/{document_id}/messages" if document_id else "/api/library/messages"
    return read_stream(browser.post(path, json={"question": question}))["result"]
