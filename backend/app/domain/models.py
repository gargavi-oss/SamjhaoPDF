"""The things the app works with."""
from dataclasses import dataclass, field
from datetime import datetime
from typing import Literal

DocumentStatus = Literal["queued", "processing", "ready", "failed"]
Basis = Literal["pdf", "general", "chat"]  # where an answer comes from


@dataclass(frozen=True)
class User:
    id: int
    email: str
    name: str
    password_hash: str | None
    google_id: str | None

    @property
    def has_password(self) -> bool:
        return self.password_hash is not None

    @property
    def has_google(self) -> bool:
        return self.google_id is not None


@dataclass(frozen=True)
class GoogleProfile:
    id: str
    email: str
    name: str


@dataclass(frozen=True)
class Document:
    id: int
    filename: str
    page_count: int
    status: DocumentStatus
    progress: int  # percent
    note: str | None  # why it is waiting or failed
    created_at: datetime
    studied_at: datetime | None = None
    lessons_total: int = 0  # 0 until the lessons are planned
    lessons_done: int = 0


@dataclass(frozen=True)
class IngestJob:
    """A document that the worker is reading."""

    id: int
    user_id: int
    filename: str
    page_count: int
    pages_done: int
    attempts: int


@dataclass(frozen=True)
class PageContent:
    text: str
    tables: list[list[list[str]]] = field(default_factory=list)  # tables > rows > cells


@dataclass(frozen=True)
class PendingPassage:
    """A passage that has no embedding yet."""

    id: int
    content: str


@dataclass(frozen=True)
class Passage:
    """A piece of a PDF that can be searched and cited."""

    document_id: int
    filename: str
    page: int
    content: str


@dataclass(frozen=True)
class Answer:
    text: str
    basis: Basis
    sources: list[Passage] = field(default_factory=list)


@dataclass(frozen=True)
class Turn:
    """One message of a conversation, as the AI sees it."""

    role: Literal["user", "assistant"]
    content: str


@dataclass(frozen=True)
class Message:
    id: int
    role: Literal["user", "assistant"]
    content: str
    sources: list[dict]  # saved copies of Passage; the quoted text is gone if the PDF was deleted
    basis: Basis


@dataclass(frozen=True)
class PageSample:
    """How a page begins, and how much text it has. Enough to plan lessons."""

    page: int
    opening: str
    chars: int


@dataclass(frozen=True)
class LessonPlan:
    title: str
    first_page: int
    last_page: int


@dataclass(frozen=True)
class Lesson:
    """One part of a PDF, explained by the teacher."""

    position: int  # starts at 1
    title: str
    first_page: int
    last_page: int
    content: str | None = None  # None until it is written
    done: bool = False
    sources: list[dict] = field(default_factory=list)


@dataclass(frozen=True)
class Card:
    front: str
    back: str


@dataclass(frozen=True)
class NewDeck:
    """Flashcards that aren't saved yet."""

    origin: str  # what they were made from, so that the same cards aren't made twice
    title: str
    basis: Basis
    points: list[str]  # the topic in short
    cards: list[Card]


@dataclass(frozen=True)
class Deck:
    id: int
    document_id: int | None  # None if made from all of the user's PDFs
    title: str
    basis: Basis
    points: list[str]
    cards: list[dict]  # saved copies of Card
    created_at: datetime


@dataclass(frozen=True)
class Usage:
    pdfs: int
    pdf_limit: int
    questions_today: int
    questions_per_day: int


# --- What happens while an answer is being made ---


@dataclass(frozen=True)
class Step:
    """The AI starts something new. Text that was written before it no longer counts."""

    name: Literal["searching", "reading", "writing", "knowledge"]


@dataclass(frozen=True)
class TextPiece:
    text: str


AnswerEvent = Step | TextPiece | Answer  # Answer is always the last one
