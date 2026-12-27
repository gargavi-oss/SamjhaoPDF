"""The background worker."""
from app.domain.errors import AIError, AIRateLimited

from .conftest import upload


def status(browser):
    document = browser.get("/api/documents").json()[0]
    return document["status"], document["progress"], document["note"]


def test_reads_every_page(world, log_in):
    asha = log_in("asha")
    upload(asha, "One.\fTwo.\fThree.")
    assert status(asha) == ("queued", 0, None)
    world.read_all()
    assert status(asha) == ("ready", 100, None)
    assert [p.page for p, _ in world.library.passages.values()] == [1, 2, 3]


def test_a_pdf_is_ready_before_it_is_indexed(world, log_in):
    asha = log_in("asha")
    upload(asha, "One.\fTwo.\fThree.")
    world.worker.process_next()
    assert status(asha) == ("ready", 100, None)
    assert world.library.count(1) == (0, 3)
    world.read_all()
    assert world.library.count(1) == (3, 3)
    assert world.library.indexed == {1}


def test_a_limit_while_indexing_disturbs_nobody(world, log_in):
    asha = log_in("asha")
    upload(asha, "One.\fTwo.\fThree.")
    world.ai.errors = [AIRateLimited("limit")]
    world.worker.process_next()
    assert world.worker.process_next() is False  # waits
    assert status(asha) == ("ready", 100, None)
    world.read_all()
    assert world.library.count(1) == (3, 3)


def test_a_new_pdf_is_read_before_an_old_one_is_indexed(world, log_in):
    asha = log_in("asha")
    upload(asha, "One.\fTwo.\fThree.")
    world.worker.process_next()
    upload(asha, "New.")
    world.worker.process_next()
    assert [d["status"] for d in asha.get("/api/documents").json()] == ["ready", "ready"]


def test_a_scan_waits_for_the_ai_and_can_be_tried_again(world, log_in):
    asha = log_in("asha")
    upload(asha, "One.\fSCAN\fThree.")
    world.ai.chat_errors = [AIRateLimited("limit")]
    world.worker.process_next()
    assert status(asha) == ("queued", 33, "Waiting for the AI's free limit. It continues by itself.")
    world.ai.chat_errors = [AIError("broken")] * 5
    for _ in range(5):
        world.worker.process_next()
    assert status(asha)[0] == "failed"
    assert asha.post("/api/documents/1/retry").status_code == 200
    world.read_all()
    assert status(asha)[0] == "ready"
    assert [p.page for p, _ in world.library.passages.values()] == [1, 2, 3]


def test_a_pdf_without_text_fails_with_a_reason(world, log_in):
    asha = log_in("asha")
    upload(asha, " ")
    world.read_all()
    assert status(asha)[::2] == ("failed", "No text was found in this PDF.")
