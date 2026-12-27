"""How a question is answered, built with LangGraph. Most questions need one or two AI calls.

START
  |-- short PDF ---------------> read_whole_document --> teach_from_pdf
  |-- first question ----------> retrieve ------------> teach_from_pdf
  |-- follow-up question ------> rewrite_question ----> retrieve

teach_from_pdf
  |-- answered ----------------> END
  |-- needs the whole PDF -----> read_overview --> teach_from_pdf
  |-- not in these passages ---> try_other_words --> retrieve (once)
  |-- not in the PDFs ---------> teach_from_knowledge --> END
"""
from collections.abc import Iterator

from langgraph.graph import END, START, StateGraph

from ..domain.models import AnswerEvent, Turn
from .nodes import AgentNodes
from .state import AgentState


class RagAgent:
    """Hides the graph behind one method, so the rest of the app doesn't depend on LangGraph."""

    def __init__(self, nodes: AgentNodes, max_searches: int):
        self._nodes = nodes
        self._max_searches = max_searches
        self._graph = self._build()

    def answer(
        self, user_id: int, document_id: int | None, question: str, history: list[Turn]
    ) -> Iterator[AnswerEvent]:
        state: AgentState = {
            "user_id": user_id,
            "document_id": document_id,
            "question": question,
            "history": history,
        }
        # "custom" is what the nodes send while they work, "values" is the state after each step.
        for mode, data in self._graph.stream(state, stream_mode=["custom", "values"]):
            if mode == "custom":
                yield data
            else:
                state = data
        yield state["answer"]

    # --- Which step comes next ---

    def _after_start(self, state: AgentState) -> str:
        if self._nodes.fits_whole(state):
            return "read_whole_document"
        return "rewrite_question" if state["history"] else "retrieve"

    def _after_teaching(self, state: AgentState) -> str:
        if state["answer"]:
            return END
        if state["complete"]:
            return "teach_from_knowledge"  # the AI has seen everything there is
        if state["needs"] == "overview":
            return "read_overview"
        return "try_other_words" if state["searches"] < self._max_searches else "teach_from_knowledge"

    def _build(self):
        nodes = self._nodes
        graph = StateGraph(AgentState)
        for step in (
            nodes.read_whole_document,
            nodes.rewrite_question,
            nodes.retrieve,
            nodes.try_other_words,
            nodes.read_overview,
            nodes.teach_from_pdf,
            nodes.teach_from_knowledge,
        ):
            graph.add_node(step.__name__, step)

        graph.add_conditional_edges(
            START, self._after_start, ["read_whole_document", "rewrite_question", "retrieve"]
        )
        graph.add_edge("rewrite_question", "retrieve")
        graph.add_edge("try_other_words", "retrieve")
        graph.add_edge("retrieve", "teach_from_pdf")
        graph.add_edge("read_whole_document", "teach_from_pdf")
        graph.add_edge("read_overview", "teach_from_pdf")
        graph.add_conditional_edges(
            "teach_from_pdf",
            self._after_teaching,
            ["read_overview", "try_other_words", "teach_from_knowledge", END],
        )
        graph.add_edge("teach_from_knowledge", END)
        return graph.compile()
