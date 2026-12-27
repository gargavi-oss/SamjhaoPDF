"""What the services need from the outside world, as interfaces ("ports").

The real versions are in db/, integrations/ and pdf/. The tests use simple fakes. container.py
is the only place that decides which one is used.
"""
from collections.abc import Iterator
from contextlib import AbstractContextManager
from typing import Protocol

from .models import (
    Answer,
    AnswerEvent,
    Deck,
    Document,
    GoogleProfile,
    IngestJob,
    Lesson,
    LessonPlan,
    Message,
    NewDeck,
    PageContent,
    PageSample,
    Passage,
    PendingPassage,
    Turn,
    User,
)

# --- Storage ----------------------------------------------------------------


class UserRepository(Protocol):
    def find_by_email(self, email: str) -> User | None: ...
    def find_by_google_id(self, google_id: str) -> User | None: ...
    def create(
        self, email: str, name: str, password_hash: str | None = None, google_id: str | None = None
    ) -> User | None:
        """None if the email or Google account is already used."""

    def update_name(self, user_id: int, name: str) -> User: ...
    def update_password(self, user_id: int, password_hash: str) -> User: ...
    def connect_google(self, user_id: int, google_id: str) -> User | None:
        """None if another user already uses this Google account."""

    def delete(self, user_id: int) -> None:
        """Also deletes everything the user has."""


class SessionRepository(Protocol):
    def create(self, token_hash: str, user_id: int, days: int) -> None: ...
    def find_user(self, token_hash: str) -> User | None: ...
    def delete(self, token_hash: str) -> None: ...
    def delete_others(self, user_id: int, keep_token_hash: str) -> None: ...


class DocumentRepository(Protocol):
    """A user's documents. Every method is limited to that user."""

    def count_all(self, user_id: int) -> int: ...
    def find_all(self, user_id: int) -> list[Document]: ...
    def find(self, user_id: int, document_id: int) -> Document | None: ...
    def create(
        self, user_id: int, filename: str, page_count: int, content_hash: str, content: bytes
    ) -> Document | None:
        """Also adds it to the ingest queue. None if the user already has this file."""

    def retry(self, user_id: int, document_id: int) -> Document | None: ...
    def delete(self, user_id: int, document_id: int) -> bool: ...


class IngestQueue(Protocol):
    """Documents waiting to be read. Only the worker uses it."""

    def requeue_interrupted(self) -> None: ...
    def claim_next(self) -> IngestJob | None: ...
    def get_file(self, document_id: int) -> bytes | None: ...
    def set_progress(self, document_id: int, progress: int) -> None: ...
    def put_back(self, document_id: int, note: str | None, attempts: int) -> None: ...
    def mark_failed(self, document_id: int, note: str) -> None: ...
    def mark_ready(self, document_id: int) -> None:
        """It can be used from now on. Its passages still have to be indexed."""

    def next_to_index(self) -> IngestJob | None: ...
    def mark_indexed(self, document_id: int) -> None: ...


class PassageRepository(Protocol):
    def save_page(self, job: IngestJob, page: int, texts: list[str], title: str) -> None:
        """Raises DocumentGone if the document was deleted."""

    def count(self, document_id: int) -> tuple[int, int]:
        """How many passages have an embedding, and how many there are."""

    def next_without_embedding(self, document_id: int, limit: int) -> list[PendingPassage]: ...
    def save_embeddings(self, passage_ids: list[int], embeddings: list[list[float]]) -> None: ...
    def search(
        self, user_id: int, document_id: int | None, query: str, embedding: list[float] | None, limit: int
    ) -> list[Passage]:
        """Search one document, or all of the user's documents if document_id is None.
        Without an embedding, it searches by words only."""

    def characters(self, user_id: int, document_id: int) -> int:
        """How much text a document has."""

    def read(self, user_id: int, document_id: int, first_page: int, last_page: int) -> list[Passage]:
        """Everything on these pages, in order."""

    def sample_pages(self, user_id: int, document_id: int, chars: int) -> list[PageSample]:
        """The first characters of every page that has text."""

    def overview(self, user_id: int, document_id: int, limit: int) -> list[Passage]:
        """Passages spread evenly over a whole document."""


class MessageRepository(Protocol):
    """document_id is None for the chat about all PDFs."""

    def find(self, user_id: int, document_id: int | None) -> list[Message]: ...
    def save_exchange(
        self, user_id: int, document_id: int | None, question: str, answer: Answer
    ) -> Message: ...
    def find_answer(self, user_id: int, message_id: int) -> tuple[Message, int | None] | None:
        """One answer of the AI, and the id of its document."""


class DeckRepository(Protocol):
    def find_all(self, user_id: int) -> list[Deck]: ...
    def find_by_origin(self, user_id: int, origin: str) -> Deck | None: ...
    def save(self, user_id: int, document_id: int | None, deck: NewDeck) -> Deck: ...
    def delete(self, user_id: int, deck_id: int) -> bool: ...


class LessonRepository(Protocol):
    def find_all(self, document_id: int, language: str) -> list[Lesson]: ...
    def create_plan(self, document_id: int, language: str, plan: list[LessonPlan]) -> None:
        """Does nothing if there is a plan already."""

    def save(self, document_id: int, language: str, position: int, answer: Answer) -> Lesson: ...
    def set_done(self, document_id: int, language: str, position: int, done: bool) -> bool:
        """False if there is no such lesson."""


class UsageRepository(Protocol):
    def questions_today(self, user_id: int) -> int: ...
    def take_question(self, user_id: int, limit: int) -> bool:
        """Counts one question. False if the user has reached the limit."""

    def give_back(self, user_id: int) -> None: ...


# --- AI ---------------------------------------------------------------------
# Three small interfaces instead of one big one, so each class asks only for what it uses.
# All of them raise AIError.


class Embedder(Protocol):
    """Questions and passages are embedded differently, so a question finds its answer."""

    batch_size: int

    def embed_passages(self, texts: list[str]) -> list[list[float]]: ...
    def embed_question(self, text: str) -> list[float]: ...


class ChatModel(Protocol):
    def reply(self, instructions: str, message: str, history: list[Turn] = ()) -> str: ...
    def stream(self, instructions: str, message: str, history: list[Turn] = ()) -> Iterator[str]:
        """The reply in pieces, as it is written."""


class ImageReader(Protocol):
    def read_page_image(self, jpeg: bytes) -> str: ...


# --- Everything else --------------------------------------------------------


class GoogleSignIn(Protocol):
    client_id: str  # empty if Google sign-in is off

    def verify(self, credential: str) -> GoogleProfile: ...


class PdfReader(Protocol):
    def count_pages(self, content: bytes) -> int:
        """Raises InvalidInput if the file can't be opened."""

    def open(self, content: bytes, first: int) -> AbstractContextManager[Iterator[PageContent]]:
        """The pages in order, starting at page number `first`."""


class QuestionAnswerer(Protocol):
    def answer(
        self, user_id: int, document_id: int | None, question: str, history: list[Turn]
    ) -> Iterator[AnswerEvent]: ...
