"""In-memory versions of the interfaces in app/domain/ports.py."""
import json
import re
from contextlib import contextmanager
from dataclasses import asdict, replace
from datetime import UTC, datetime

from app.agent.graph import RagAgent
from app.agent.nodes import AgentNodes
from app.agent.search import PassageFinder
from app.config import Settings
from app.container import Container
from app.domain.errors import InvalidInput
from app.domain.models import (
    Deck,
    Document,
    GoogleProfile,
    IngestJob,
    Lesson,
    Message,
    PageContent,
    PageSample,
    Passage,
    PendingPassage,
    User,
)
from app.services.auth_service import AuthService
from app.services.chat_service import ChatService
from app.services.document_service import DocumentService
from app.services.flashcard_service import FlashcardService
from app.services.ingest_service import IngestWorker
from app.services.lesson_service import LessonService
from app.services.usage_service import UsageService
from app.utils.chunker import Chunker
from app.utils.rate_limit import FailureLimiter


class FakeUsers:
    def __init__(self):
        self.rows: dict[int, User] = {}

    def _find(self, **wanted) -> User | None:
        key, value = next(iter(wanted.items()))
        return next((u for u in self.rows.values() if getattr(u, key) == value), None)

    def find_by_email(self, email):
        return self._find(email=email)

    def find_by_google_id(self, google_id):
        return self._find(google_id=google_id)

    def create(self, email, name, password_hash=None, google_id=None):
        if self._find(email=email):
            return None
        user = User(len(self.rows) + 1, email, name, password_hash, google_id)
        self.rows[user.id] = user
        return user

    def _update(self, user_id, **changes):
        self.rows[user_id] = replace(self.rows[user_id], **changes)
        return self.rows[user_id]

    def update_name(self, user_id, name):
        return self._update(user_id, name=name)

    def update_password(self, user_id, password_hash):
        return self._update(user_id, password_hash=password_hash)

    def connect_google(self, user_id, google_id):
        owner = self.find_by_google_id(google_id)
        return None if owner and owner.id != user_id else self._update(user_id, google_id=google_id)


    def delete(self, user_id):
        del self.rows[user_id]


class FakeSessions:
    def __init__(self, users: FakeUsers):
        self.users = users
        self.rows: dict[str, int] = {}

    def create(self, token_hash, user_id, days):
        self.rows[token_hash] = user_id

    def find_user(self, token_hash):
        return self.users.rows.get(self.rows.get(token_hash))

    def delete(self, token_hash):
        self.rows.pop(token_hash, None)

    def delete_others(self, user_id, keep_token_hash):
        self.rows = {t: u for t, u in self.rows.items() if u != user_id or t == keep_token_hash}


class FakeLibrary:
    """DocumentRepository, IngestQueue and PassageRepository in one, because they share data."""

    def __init__(self):
        self.documents: dict[int, tuple[int, Document]] = {}  # id -> (owner, document)
        self.files: dict[int, bytes] = {}
        self.jobs: dict[int, IngestJob] = {}
        self.passages: dict[int, tuple[Passage, list[float] | None]] = {}
        self.searches: list[str] = []
        self.indexed: set[int] = set()

    # DocumentRepository
    def count_all(self, user_id):
        return len(self.find_all(user_id))

    def find_all(self, user_id):
        return [d for owner, d in self.documents.values() if owner == user_id]

    def find(self, user_id, document_id):
        owner, document = self.documents.get(document_id, (None, None))
        return document if owner == user_id else None

    def create(self, user_id, filename, page_count, content_hash, content):
        if any(o == user_id and self.files.get(i) == content for i, (o, _) in self.documents.items()):
            return None
        i = len(self.documents) + 1
        document = Document(i, filename, page_count, "queued", 0, None, datetime.now(UTC))
        self.documents[i] = (user_id, document)
        self.files[i] = content
        self.jobs[i] = IngestJob(i, user_id, filename, page_count, 0, 0)
        return document

    def retry(self, user_id, document_id):
        document = self.find(user_id, document_id)
        if document is None or document.status != "failed":
            return None
        self._set(document_id, status="queued", note=None)
        return self.find(user_id, document_id)

    def delete(self, user_id, document_id):
        return self.find(user_id, document_id) is not None and bool(self.documents.pop(document_id))

    def _set(self, document_id, **changes):
        owner, document = self.documents[document_id]
        self.documents[document_id] = (owner, replace(document, **changes))

    # IngestQueue
    def requeue_interrupted(self):
        pass

    def claim_next(self):
        for i, (_, document) in self.documents.items():
            if document.status == "queued":
                self._set(i, status="processing", note=None)
                return self.jobs[i]
        return None

    def get_file(self, document_id):
        return self.files.get(document_id)

    def set_progress(self, document_id, progress):
        self._set(document_id, progress=progress)

    def put_back(self, document_id, note, attempts):
        self._set(document_id, status="queued", note=note)
        self.jobs[document_id] = replace(self.jobs[document_id], attempts=attempts)

    def mark_failed(self, document_id, note):
        self._set(document_id, status="failed", note=note)

    def mark_ready(self, document_id):
        self._set(document_id, status="ready", progress=100, note=None)

    def next_to_index(self):
        ready = [i for i, (_, d) in self.documents.items() if d.status == "ready"]
        return next((self.jobs[i] for i in ready if i not in self.indexed), None)

    def mark_indexed(self, document_id):
        self.indexed.add(document_id)

    # PassageRepository
    def save_page(self, job, page, texts, title):
        for text in texts:
            passage = Passage(job.id, job.filename, page, text)
            self.passages[len(self.passages) + 1] = (passage, None)
        self.jobs[job.id] = replace(self.jobs[job.id], pages_done=page)

    def _of(self, document_id):
        return {i: p for i, p in self.passages.items() if p[0].document_id == document_id}

    def count(self, document_id):
        rows = self._of(document_id).values()
        return sum(e is not None for _, e in rows), len(rows)

    def next_without_embedding(self, document_id, limit):
        rows = self._of(document_id).items()
        return [PendingPassage(i, p.content) for i, (p, e) in rows if e is None][:limit]

    def save_embeddings(self, passage_ids, embeddings):
        for i, embedding in zip(passage_ids, embeddings, strict=True):
            self.passages[i] = (self.passages[i][0], embedding)

    def search(self, user_id, document_id, query, embedding, limit):
        self.searches.append(query)
        words = set(query.lower().replace("?", "").split())
        found = [
            p
            for p, _ in self.passages.values()
            if self.documents[p.document_id][0] == user_id
            and document_id in (None, p.document_id)
            and words & set(p.content.lower().replace(".", "").split())
        ]
        return found[:limit]

    def characters(self, user_id, document_id):
        return sum(len(p.content) for p, _ in self._of(document_id).values())

    def read(self, user_id, document_id, first_page, last_page):
        return [p for p, _ in self._of(document_id).values() if first_page <= p.page <= last_page]

    def sample_pages(self, user_id, document_id, chars):
        pages: dict[int, str] = {}
        for p, _ in self._of(document_id).values():
            pages[p.page] = pages.get(p.page, "") + p.content
        return [PageSample(page, text[:chars], len(text)) for page, text in pages.items()]

    def overview(self, user_id, document_id, limit):
        return [p for p, _ in self._of(document_id).values()][:limit]


class FakeMessages:
    def __init__(self):
        self.rows: list[tuple[int, int | None, Message]] = []

    def find(self, user_id, document_id):
        return [m for u, d, m in self.rows if (u, d) == (user_id, document_id)]

    def save_exchange(self, user_id, document_id, question, answer):
        for role, text, sources, basis in (
            ("user", question, [], "pdf"),
            ("assistant", answer.text, [asdict(s) for s in answer.sources], answer.basis),
        ):
            message = Message(len(self.rows) + 1, role, text, sources, basis)
            self.rows.append((user_id, document_id, message))
        return message

    def find_answer(self, user_id, message_id):
        for owner, document_id, message in self.rows:
            if (owner, message.id, message.role) == (user_id, message_id, "assistant"):
                return message, document_id
        return None


class FakeDecks:
    def __init__(self):
        self.rows: dict[int, tuple[int, str, Deck]] = {}

    def find_all(self, user_id):
        return [deck for owner, _, deck in self.rows.values() if owner == user_id]

    def find_by_origin(self, user_id, origin):
        return next((d for u, o, d in self.rows.values() if (u, o) == (user_id, origin)), None)

    def save(self, user_id, document_id, new):
        i, cards = len(self.rows) + 1, [asdict(card) for card in new.cards]
        deck = Deck(i, document_id, new.title, new.basis, new.points, cards, datetime.now(UTC))
        self.rows[i] = (user_id, new.origin, deck)
        return deck

    def delete(self, user_id, deck_id):
        owner = self.rows.get(deck_id, (None,))[0]
        return owner == user_id and bool(self.rows.pop(deck_id))


class FakeLessons:
    def __init__(self):
        self.rows: dict[tuple[int, str], list[Lesson]] = {}

    def find_all(self, document_id, language):
        return list(self.rows.get((document_id, language), []))

    def create_plan(self, document_id, language, plan):
        lessons = [Lesson(n, p.title, p.first_page, p.last_page) for n, p in enumerate(plan, 1)]
        self.rows.setdefault((document_id, language), lessons)

    def save(self, document_id, language, position, answer):
        lessons = self.rows[document_id, language]
        sources = [asdict(s) for s in answer.sources]
        lessons[position - 1] = replace(lessons[position - 1], content=answer.text, sources=sources)
        return lessons[position - 1]

    def set_done(self, document_id, language, position, done):
        lessons = self.rows.get((document_id, language), [])
        if not 1 <= position <= len(lessons):
            return False
        lessons[position - 1] = replace(lessons[position - 1], done=done)
        return True


class FakeUsage:
    def __init__(self):
        self.rows: dict[int, int] = {}

    def questions_today(self, user_id):
        return self.rows.get(user_id, 0)

    def take_question(self, user_id, limit):
        if self.questions_today(user_id) >= limit:
            return False
        self.rows[user_id] = self.questions_today(user_id) + 1
        return True

    def give_back(self, user_id):
        self.rows[user_id] -= 1


DECK = {
    "title": "Warranty",
    "points": ["It is a promise."],
    "cards": [{"front": "How long is it?", "back": "**18 months** [1]."}],
}


class FakeAI:
    """Replies with what the test puts in `replies`. A list gives one reply after the other."""

    batch_size = 2
    STARTS = {
        "Rewrite": "rewrite",
        "A search": "other_query",
        "You plan": "plan",
        "You make flashcards from": "cards_text",
        "You make flashcards about a topic for": "cards_pdf",
        "You make flashcards about a topic from": "cards_general",
        "You are SamjhaoPDF, a patient teacher. You teach": "lesson",
        "You are SamjhaoPDF, a patient teacher who helps a student understand their PDFs.\nThe numbered": "answer",
        "You are SamjhaoPDF, a patient teacher who helps a student understand their PDFs.\nThe PDFs": "general",
    }

    def __init__(self):
        self.calls: list[str] = []
        self.seen: list[str] = []  # the instructions of each call
        self.errors: list[Exception] = []  # raised by the next embed calls
        self.chat_errors: list[Exception] = []
        self.replies = {
            "rewrite": "",
            "other_query": "",
            "answer": "It is 18 months [1].",
            "general": "Generally, two years.",
            "plan": "",
            "cards_text": DECK,
            "cards_pdf": DECK,
            "cards_general": DECK,
            "lesson": "A warranty is a promise [1].",
        }

    def embed_passages(self, texts):
        if self.errors:
            raise self.errors.pop(0)
        return [[1.0, 0.0] for _ in texts]

    def embed_question(self, text):
        return self.embed_passages([text])[0]

    def reply(self, instructions, message, history=()):
        if self.chat_errors:
            raise self.chat_errors.pop(0)
        step = next(name for start, name in self.STARTS.items() if instructions.startswith(start))
        self.calls.append(step)
        self.seen.append(instructions)
        reply = self.replies[step]
        if isinstance(reply, list):
            reply = reply.pop(0) if len(reply) > 1 else reply[0]
        return reply if isinstance(reply, str) else json.dumps(reply)

    def stream(self, instructions, message, history=()):
        yield from re.findall(r".{1,4}", self.reply(instructions, message, history), re.S)


class FakePdfReader:
    """A "PDF" is text here, with a form feed between pages. The page "SCAN" needs the AI."""

    def __init__(self, ai=None):
        self.ai = ai

    def count_pages(self, content):
        if not content.startswith(b"%PDF"):
            raise InvalidInput("Couldn't read this file. Is it a PDF without a password?")
        return content.count(b"\f") + 1

    @contextmanager
    def open(self, content, first):
        pages = content.decode().removeprefix("%PDF").split("\f")
        yield (PageContent(self._read(page)) for page in pages[first - 1 :])

    def _read(self, page):
        return self.ai.reply("Rewrite", "") or "Scanned text" if page == "SCAN" else page


class FakeGoogle:
    client_id = "test"

    def verify(self, credential):
        google_id, email = credential.split(" ")
        return GoogleProfile(google_id, email, "Google User")


class World:
    """The whole app, made of fakes."""

    def __init__(self):
        self.ai = FakeAI()
        self.library = FakeLibrary()
        self.users = FakeUsers()
        self.worker = IngestWorker(
            self.library,
            self.library,
            FakePdfReader(self.ai),
            Chunker(200, 20),
            self.ai,
            embed_dim=2,
            first_pause=0,
        )
        finder = PassageFinder(self.library, self.ai, whole_document_chars=100, top_k=8)
        nodes = AgentNodes(self.library, self.ai, finder, overview_passages=40)
        self.agent = RagAgent(nodes, max_searches=2)
        auth = AuthService(
            self.users, FakeSessions(self.users), FakeGoogle(), FailureLimiter(3, 60), session_days=1
        )
        documents = DocumentService(self.library, FakePdfReader(), lambda: None, 1, pdf_limit=3)
        usage = UsageService(FakeUsage(), documents.count, 3, questions_per_day=5)
        lessons = LessonService(documents, FakeLessons(), self.library, self.ai, usage)
        messages = FakeMessages()
        flashcards = FlashcardService(
            documents, lessons, messages, FakeDecks(), finder, self.ai, usage
        )
        chat = ChatService(documents, messages, self.agent, usage, history_messages=6)
        settings = Settings(_env_file=None)
        self.container = Container(
            settings,
            auth,
            documents,
            chat,
            lessons,
            flashcards,
            usage,
            lambda: None,
            lambda: None,
        )

    def read_all(self):
        while self.worker.process_next():
            pass
