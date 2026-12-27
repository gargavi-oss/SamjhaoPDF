"""Builds every object and connects them. The only place that knows which classes are used.

To swap a part, for example another database or AI provider, write a class with the methods from
domain/ports.py and use it here.
"""
from collections.abc import Callable
from dataclasses import dataclass
from threading import Thread

from .agent.graph import RagAgent
from .agent.nodes import AgentNodes
from .agent.search import PassageFinder
from .config import Settings
from .db.connection import create_pool, create_tables
from .db.deck_repository import PostgresDeckRepository
from .db.document_repository import PostgresDocumentRepository
from .db.ingest_queue import PostgresIngestQueue
from .db.lesson_repository import PostgresLessonRepository
from .db.message_repository import PostgresMessageRepository
from .db.passage_repository import PostgresPassageRepository
from .db.session_repository import PostgresSessionRepository
from .db.usage_repository import PostgresUsageRepository
from .db.user_repository import PostgresUserRepository
from .integrations.ai import ChatWithBackup, OpenAICompatibleChat, OpenAICompatibleEmbedder
from .integrations.google import GoogleIdentity
from .integrations.local_embedder import LocalEmbedder
from .pdf.reader import PdfFileReader
from .pdf.strategies import ScannedPage, TextPage
from .services.auth_service import AuthService
from .services.chat_service import ChatService
from .services.document_service import DocumentService
from .services.flashcard_service import FlashcardService
from .services.ingest_service import IngestWorker
from .services.lesson_service import LessonService
from .services.usage_service import UsageService
from .utils.chunker import Chunker
from .utils.rate_limit import FailureLimiter


@dataclass(frozen=True)
class Container:
    settings: Settings
    auth: AuthService
    documents: DocumentService
    chat: ChatService
    lessons: LessonService
    flashcards: FlashcardService
    usage: UsageService
    start: Callable[[], None]
    stop: Callable[[], None]


def _chat_model(settings: Settings) -> ChatWithBackup | OpenAICompatibleChat:
    def connect(model: str, retries: int) -> OpenAICompatibleChat:
        return OpenAICompatibleChat(settings.llm_base_url, settings.llm_api_key, model, retries)

    if not settings.backup_model:
        return connect(settings.chat_model, retries=3)
    # Don't wait for a busy model when another one can start right away.
    return ChatWithBackup(
        connect(settings.chat_model, retries=0), connect(settings.backup_model, retries=3)
    )


def _embedder(settings: Settings) -> LocalEmbedder | OpenAICompatibleEmbedder:
    if settings.embed_provider == "local":
        return LocalEmbedder(settings.embed_model, settings.embed_dim)
    return OpenAICompatibleEmbedder(
        settings.embed_base_url or settings.llm_base_url,
        settings.embed_api_key or settings.llm_api_key,
        settings.embed_model,
    )


def build_container(settings: Settings) -> Container:
    pool = create_pool(settings.database_url)
    passages = PostgresPassageRepository(pool)
    chat_model = _chat_model(settings)
    embedder = _embedder(settings)
    pdf_reader = PdfFileReader([ScannedPage(chat_model), TextPage()])

    worker = IngestWorker(
        PostgresIngestQueue(pool),
        passages,
        pdf_reader,
        Chunker(settings.passage_size, settings.passage_overlap),
        embedder,
        settings.embed_dim,
    )
    finder = PassageFinder(
        passages, embedder, settings.whole_document_chars, settings.top_k
    )
    agent = RagAgent(
        AgentNodes(
            passages,
            chat_model,
            finder,
            settings.overview_passages,
        ),
        settings.max_searches,
    )

    auth = AuthService(
        PostgresUserRepository(pool),
        PostgresSessionRepository(pool),
        GoogleIdentity(settings.google_client_id),
        FailureLimiter(max_failures=10, window_seconds=15 * 60),
        settings.session_days,
    )
    documents = DocumentService(
        PostgresDocumentRepository(pool),
        pdf_reader,
        worker.wake,
        settings.max_upload_mb,
        settings.pdf_limit,
    )
    usage = UsageService(
        PostgresUsageRepository(pool),
        documents.count,
        settings.pdf_limit,
        settings.questions_per_day,
    )
    messages = PostgresMessageRepository(pool)
    chat = ChatService(documents, messages, agent, usage, settings.history_messages)
    lessons = LessonService(
        documents, PostgresLessonRepository(pool), passages, chat_model, usage
    )

    flashcards = FlashcardService(
        documents, lessons, messages, PostgresDeckRepository(pool), finder, chat_model, usage
    )

    def start() -> None:
        create_tables(settings.database_url, settings.embed_model, settings.embed_dim)
        pool.open(wait=True)
        Thread(target=embedder.prepare, name="load-model", daemon=True).start()
        worker.start()

    def stop() -> None:
        worker.stop()
        pool.close()

    return Container(settings, auth, documents, chat, lessons, flashcards, usage, start, stop)
