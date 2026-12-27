"""The search that chat and flashcards share."""
import logging

from ..domain.errors import AIError
from ..domain.models import Passage
from ..domain.ports import Embedder, PassageRepository

logger = logging.getLogger("uvicorn.error")

LAST_PAGE = 1_000_000


class PassageFinder:
    def __init__(
        self, passages: PassageRepository, embedder: Embedder, whole_document_chars: int, top_k: int
    ):
        self._passages = passages
        self._embedder = embedder
        self._whole_document_chars = whole_document_chars
        self._top_k = top_k

    def fits_whole(self, user_id: int, document_id: int | None) -> bool:
        """A short PDF is given to the AI completely. That is faster than a search, and better."""
        return document_id is not None and (
            self._passages.characters(user_id, document_id) <= self._whole_document_chars
        )

    def read_whole(self, user_id: int, document_id: int) -> list[Passage]:
        return self._passages.read(user_id, document_id, 1, LAST_PAGE)

    def search(self, user_id: int, document_id: int | None, query: str) -> list[Passage]:
        """The best passages in one PDF, or in all of the user's PDFs."""
        try:
            embedding = self._embedder.embed_question(query)
        except AIError as exc:
            logger.warning("Searching by words only: %s", exc)
            embedding = None
        return self._passages.search(user_id, document_id, query, embedding, self._top_k)
