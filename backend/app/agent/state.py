from typing import Literal, TypedDict

from ..domain.models import Answer, Passage, Turn


class AgentState(TypedDict, total=False):
    """The data that moves through the graph. Each node returns the keys it changes."""

    # Set by RagAgent.answer
    user_id: int
    document_id: int | None  # None: search all of the user's PDFs
    question: str
    history: list[Turn]

    # Set by the nodes
    complete: bool  # the passages are the whole PDF, or spread over all of it
    search_query: str  # what we search for
    searches: int  # how many searches have run
    passages: list[Passage]

    answer: Answer | None  # None: the AI needs something else, see `needs`
    needs: Literal["overview", "another_search"]
