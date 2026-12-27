"""Teaching a whole PDF."""
import pytest

from app.domain.errors import AIRateLimited
from app.domain.models import PageSample
from app.utils.lesson_plan import make_plan

from .conftest import read_stream, upload

LESSONS = "/api/documents/1/lessons/en"


def pages(*chars):
    return [PageSample(n, "text", size) for n, size in enumerate(chars, 1)]


def ranges(plan):
    return [(p.title, p.first_page, p.last_page) for p in plan]


def test_the_plan_covers_every_page():
    suggested = [{"title": "Trees", "first_page": 5}, {"title": "Graphs", "first_page": 2}]
    assert ranges(make_plan(suggested, pages(*[3000] * 8))) == [("Graphs", 1, 4), ("Trees", 5, 8)]


@pytest.mark.parametrize("suggested", [None, "x", [], [1, {"title": ""}, {"title": "A", "first_page": 99}]])
def test_a_useless_suggestion_still_gives_a_plan(suggested):
    plan = make_plan(suggested, pages(*[3500] * 5))
    assert ranges(plan) == [("1–3", 1, 3), ("4–5", 4, 5)]


def test_topics_on_one_page_are_joined_and_long_lessons_are_split():
    suggested = [{"title": "A", "first_page": 1}, {"title": "B", "first_page": 1}]
    assert ranges(make_plan(suggested, pages(20_000, 20_000))) == [
        ("A; B (1/2)", 1, 1),
        ("A; B (2/2)", 2, 2),
    ]


@pytest.fixture
def asha(world, log_in):
    browser = log_in("asha")
    upload(browser, "\f".join(f"Page {n}. " + "text " * 1000 for n in range(1, 5)))
    world.ai.replies["plan"] = {
        "lessons": [{"title": "Pumps", "first_page": 1}, {"title": "Filters", "first_page": 3}]
    }
    return browser


def test_a_pdf_is_planned_once_and_taught_lesson_by_lesson(world, asha):
    assert asha.post(LESSONS).status_code == 409  # still being read
    world.read_all()
    assert asha.get(LESSONS).json() == []
    plan = asha.post(LESSONS).json()
    assert [(p["title"], p["first_page"], p["last_page"], p["content"]) for p in plan] == [
        ("Pumps", 1, 2, None),
        ("Filters", 3, 4, None),
    ]
    assert asha.post(LESSONS).json() == plan
    assert world.ai.calls == ["plan"]

    lesson = read_stream(asha.post(LESSONS + "/1"))["result"]
    assert (lesson["content"], lesson["sources"][0]["page"]) == ("A warranty is a promise [1].", 1)
    assert "Page 2." in world.ai.seen[-1] and "Page 4." not in world.ai.seen[-1]
    assert [bool(p["content"]) for p in asha.get(LESSONS).json()] == [True, False]
    assert asha.post(LESSONS + "/3").status_code == 404
    assert asha.post("/api/documents/1/lessons/xx").status_code == 400


def test_a_lesson_can_be_finished_by_its_owner_only(world, asha, log_in):
    world.read_all()
    asha.post(LESSONS)
    assert log_in("ben").put(LESSONS + "/1/done", json={"done": True}).status_code == 404
    assert asha.put(LESSONS + "/1/done", json={"done": True}).status_code == 204
    assert [lesson["done"] for lesson in asha.get(LESSONS).json()] == [True, False]
    assert asha.put(LESSONS + "/9/done", json={"done": True}).status_code == 404


def test_a_lesson_that_fails_is_not_counted(world, asha):
    world.read_all()
    asha.post(LESSONS)
    world.ai.chat_errors = [AIRateLimited("The AI is busy.")]
    assert read_stream(asha.post(LESSONS + "/1"))["detail"] == "The AI is busy."
    assert asha.get("/api/account/usage").json()["questions_today"] == 0
