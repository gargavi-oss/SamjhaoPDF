"""Flashcards from a topic, an answer or a lesson."""
import pytest

from app.utils.deck import read_deck

from .conftest import ask, read_stream, upload

CARDS = "/api/flashcards"
LESSONS = "/api/documents/1/lessons/en"


@pytest.fixture
def asha(world, log_in):
    browser = log_in("asha")
    upload(browser, "The warranty is 18 months. " * 20)
    world.read_all()
    return browser


def make(browser, topic="warranty", document_id=1):
    body = {"document_id": document_id, "topic": topic, "language": "en"}
    return browser.post(CARDS + "/topic", json=body)


def used(browser):
    return browser.get("/api/account/usage").json()["questions_today"]


def test_a_topic_becomes_cards_once(world, asha):
    deck = make(asha).json()
    assert (deck["title"], deck["basis"], deck["document_id"]) == ("Warranty", "pdf", 1)
    assert deck["cards"] == [{"front": "How long is it?", "back": "18 months."}]
    assert make(asha, " Warranty ").json() == deck  # not made twice
    assert (world.ai.calls, used(asha)) == (["cards_pdf"], 1)
    assert asha.get(CARDS).json() == [deck]


def test_a_topic_that_is_not_in_the_pdf_is_marked(world, asha):
    world.ai.replies["cards_pdf"] = {"cards": []}
    assert make(asha).json()["basis"] == "general"
    world.ai.calls.clear()
    assert make(asha, "volcanoes", None).json()["basis"] == "general"  # nothing found
    assert world.ai.calls == ["cards_general"]


def test_cards_from_an_answer_and_a_lesson(world, asha):
    message = ask(asha, "How long is the warranty?", 1)
    deck = asha.post(f"{CARDS}/message/{message['id']}").json()
    assert (deck["document_id"], deck["basis"]) == (1, "pdf")
    assert message["content"] in world.ai.seen[-1]
    assert asha.post(f"{CARDS}/message/{message['id'] - 1}").status_code == 404  # the question

    asha.post(LESSONS)
    assert asha.post(CARDS + "/lesson/1/en/1").status_code == 409  # not written yet
    read_stream(asha.post(LESSONS + "/1"))
    assert asha.post(CARDS + "/lesson/1/en/1").status_code == 200
    assert "A warranty is a promise" in world.ai.seen[-1]
    assert asha.post(CARDS + "/lesson/1/en/2").status_code == 404


def test_cards_are_private(asha, log_in):
    message = ask(asha, "How long is the warranty?", 1)
    deck = make(asha).json()
    ben = log_in("ben")
    assert ben.get(CARDS).json() == []
    assert make(ben).status_code == 404
    assert ben.post(f"{CARDS}/message/{message['id']}").status_code == 404
    assert ben.delete(f"{CARDS}/{deck['id']}").status_code == 404
    assert asha.delete(f"{CARDS}/{deck['id']}").status_code == 204
    assert asha.get(CARDS).json() == []


def test_failed_cards_are_not_counted(world, asha):
    world.ai.replies["cards_pdf"] = world.ai.replies["cards_general"] = "Sorry, no."
    assert make(asha).status_code == 502
    assert used(asha) == 0


def test_a_strange_reply_is_cleaned():
    title, points, cards = read_deck(
        {"title": 5, "points": "x", "cards": [1, {"front": "a"}, {"front": "`A`?", "back": "b " * 400}]}
    )
    assert (title, points, len(cards)) == ("", [], 1)
    assert cards[0].front == "A?" and len(cards[0].back) <= 401 and cards[0].back.endswith("…")
