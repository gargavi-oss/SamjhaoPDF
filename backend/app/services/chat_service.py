"""Answers questions and saves the conversation.

document_id is None for the chat about all of the user's PDFs.
"""
from collections.abc import Iterator

from ..domain.models import Answer, Message, Step, TextPiece, Turn
from ..domain.ports import MessageRepository, QuestionAnswerer
from ..utils.text import remove_citations
from .document_service import DocumentService
from .usage_service import UsageService


class ChatService:
    def __init__(
        self,
        documents: DocumentService,
        messages: MessageRepository,
        answerer: QuestionAnswerer,
        usage: UsageService,
        history_messages: int,
    ):
        self._documents = documents
        self._messages = messages
        self._answerer = answerer
        self._usage = usage
        self._history_messages = history_messages

    def list(self, user_id: int, document_id: int | None) -> list[Message]:
        if document_id is not None:
            self._documents.get(user_id, document_id)
        return self._messages.find(user_id, document_id)

    def ask(
        self, user_id: int, document_id: int | None, question: str
    ) -> Iterator[Step | TextPiece | Message]:
        """Checks everything first, so errors come before the first piece of the answer.
        The last thing it yields is the saved message."""
        if document_id is not None:
            self._documents.get_ready(user_id, document_id)
        self._usage.take_question(user_id)
        return self._answer(user_id, document_id, question)

    def _answer(
        self, user_id: int, document_id: int | None, question: str
    ) -> Iterator[Step | TextPiece | Message]:
        try:
            recent = self._messages.find(user_id, document_id)[-self._history_messages :]
            history = [Turn(m.role, remove_citations(m.content)) for m in recent]
            for event in self._answerer.answer(user_id, document_id, question, history):
                if isinstance(event, Answer):
                    event = self._messages.save_exchange(user_id, document_id, question, event)
                yield event
        except Exception:
            self._usage.give_back(user_id)
            raise
