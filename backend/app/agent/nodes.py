"""The steps of the agent. Each takes the state and returns what it changed."""
from langgraph.config import get_stream_writer

from ..domain.models import Answer, Step, TextPiece
from ..domain.ports import ChatModel, PassageRepository
from ..utils.text import match_citations, number_passages
from . import prompts
from .search import PassageFinder
from .state import AgentState

# What the AI replies when it can't answer from the passages. The student never sees these.
MARKERS = {"NOT_IN_PDF": "another_search", "NEED_OVERVIEW": "overview"}


class AgentNodes:
    def __init__(
        self,
        passages: PassageRepository,
        chat: ChatModel,
        finder: PassageFinder,
        overview_passages: int,
    ):
        self._passages = passages
        self._chat = chat
        self._finder = finder
        self._overview_passages = overview_passages

    def fits_whole(self, state: AgentState) -> bool:
        return self._finder.fits_whole(state["user_id"], state["document_id"])

    def read_whole_document(self, state: AgentState) -> dict:
        get_stream_writer()(Step("reading"))
        passages = self._finder.read_whole(state["user_id"], state["document_id"])
        return {"passages": passages, "complete": True}

    def rewrite_question(self, state: AgentState) -> dict:
        """Turn a follow-up like "tell me more about that" into something we can search for."""
        get_stream_writer()(Step("searching"))
        query = self._chat.reply(prompts.REWRITE, state["question"], state["history"])
        return {"search_query": query or state["question"]}

    def retrieve(self, state: AgentState) -> dict:
        """Find the best passages in one PDF, or in all of the user's PDFs."""
        get_stream_writer()(Step("searching"))
        query = state.get("search_query") or state["question"]
        passages = self._finder.search(state["user_id"], state["document_id"], query)
        return {
            "search_query": query,
            "passages": passages,
            "searches": state.get("searches", 0) + 1,
            "complete": False,
        }

    def try_other_words(self, state: AgentState) -> dict:
        query = self._chat.reply(prompts.OTHER_QUERY, state["search_query"])
        return {"search_query": query or state["question"]}

    def read_overview(self, state: AgentState) -> dict:
        """A summary of a long PDF needs passages from all over it, not the few a search finds."""
        get_stream_writer()(Step("reading"))
        document_id = state["document_id"] or state["passages"][0].document_id
        passages = self._passages.overview(state["user_id"], document_id, self._overview_passages)
        return {"passages": passages, "complete": True}

    def teach_from_pdf(self, state: AgentState) -> dict:
        """Explain with the passages, with citations."""
        passages = state["passages"]
        if not passages:
            return {"answer": None, "needs": "another_search"}
        extent = prompts.COMPLETE if state["complete"] else prompts.PARTS
        text = self._write("writing", prompts.ANSWER + extent + number_passages(passages), state)
        needs = next((need for marker, need in MARKERS.items() if marker in text[:40]), None)
        if needs or not text:
            return {"answer": None, "needs": needs or "another_search"}
        text, sources = match_citations(text, passages)
        # Without a single citation it was a greeting, or something else that needs no source.
        return {"answer": Answer(text, "pdf" if sources else "chat", sources)}

    def teach_from_knowledge(self, state: AgentState) -> dict:
        """The PDFs don't have the answer. The app labels this answer as general knowledge."""
        text = self._write("knowledge", prompts.GENERAL, state)
        return {"answer": Answer(text or "I don't know.", "general")}

    def _write(self, step: str, instructions: str, state: AgentState) -> str:
        """Send the text to the student while it is written."""
        send = get_stream_writer()
        send(Step(step))
        text, sent = "", 0
        for piece in self._chat.stream(instructions, state["question"], state["history"]):
            text += piece
            start = text.strip()
            if any(m.startswith(start[: len(m)]) for m in MARKERS):
                continue  # this may become a marker
            send(TextPiece(text[sent:]))
            sent = len(text)
        return text.strip()
