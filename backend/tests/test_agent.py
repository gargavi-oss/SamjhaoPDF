"""Which path the teacher takes, and what the student sees."""
import pytest

from app.domain.errors import AIUnavailable
from app.domain.models import Step, TextPiece, Turn

from .conftest import upload

LONG = "The pump warranty is 18 months.\fOil the bearing.\f" + "More about filters. " * 9


@pytest.fixture
def ask(world, log_in):
    """Document 1 is too long to be read whole, document 2 is short."""
    asha = log_in("asha")
    upload(asha, LONG, "manual.pdf")
    upload(asha, "Rent is 9,000.\fNotice is two months.", "lease.pdf")
    world.read_all()

    def answer(question, history=(), document_id=None):
        *world.events, result = world.agent.answer(1, document_id, question, list(history))
        return result

    return answer


def shown(world):
    """What is left on the screen. A new step clears it."""
    text = ""
    for event in world.events:
        text = "" if isinstance(event, Step) else text + event.text
    return text


def test_one_ai_call_for_a_question(world, ask):
    answer = ask("How long is the pump warranty?")
    assert (answer.basis, answer.text) == ("pdf", "It is 18 months [1].")
    assert [(s.filename, s.page) for s in answer.sources] == [("manual.pdf", 1)]
    assert world.ai.calls == ["answer"]
    assert [e.name for e in world.events if isinstance(e, Step)] == ["searching", "writing"]
    assert shown(world) == "It is 18 months [1]."


def test_a_short_pdf_is_read_whole_without_a_search(world, ask):
    history = [Turn("user", "Hi")]
    assert ask("What is the notice?", history, document_id=2).sources[0].filename == "lease.pdf"
    assert world.ai.calls == ["answer"]
    assert world.library.searches == []
    assert "Rent is 9,000." in world.ai.seen[0]
    assert "Notice is two months." in world.ai.seen[0]


def test_a_follow_up_is_rewritten_before_the_search(world, ask):
    world.ai.replies["rewrite"] = "How long is the pump warranty?"
    ask("And how long is it?", [Turn("user", "Tell me about the pump warranty")])
    assert world.library.searches == ["How long is the pump warranty?"]


def test_searches_again_with_other_words(world, ask):
    world.ai.replies |= {"answer": ["NOT_IN_PDF", "Oil it [1]."], "other_query": "bearing"}
    answer = ask("pump lubrication")
    assert answer.sources[0].page == 2
    assert world.library.searches == ["pump lubrication", "bearing"]


def test_uses_general_knowledge_when_the_pdfs_have_nothing(world, ask):
    world.ai.replies["answer"] = "NOT_IN_PDF"
    answer = ask("Who sells the pump?")
    assert (answer.basis, answer.sources) == ("general", [])
    assert all("NOT_IN" not in e.text for e in world.events if isinstance(e, TextPiece))
    assert shown(world) == "Generally, two years."


def test_a_whole_short_pdf_without_the_answer_is_not_searched_again(world, ask):
    world.ai.replies["answer"] = "NOT_IN_PDF"
    assert ask("Who is the owner?", document_id=2).basis == "general"
    assert world.ai.calls == ["answer", "general"]


def test_a_summary_of_a_long_pdf_reads_all_of_it(world, ask):
    world.ai.replies["answer"] = ["NEED_OVERVIEW", "A pump [1] and a bearing [2]."]
    assert [s.page for s in ask("Summarise the pump manual", document_id=1).sources] == [1, 2]


def test_a_greeting_has_no_label(world, ask):
    world.ai.replies["answer"] = "Hello! What shall we learn?"
    assert ask("Hi", document_id=2).basis == "chat"


def test_searches_by_words_when_the_embeddings_fail(world, ask):
    world.ai.errors = [AIUnavailable("offline")]
    assert ask("How long is the pump warranty?").basis == "pdf"
