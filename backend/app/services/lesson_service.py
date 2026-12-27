"""Teaches a whole PDF, lesson by lesson. A lesson is written when it is opened, and then kept."""
from collections.abc import Iterator

from ..agent import prompts
from ..domain.errors import AIError, InvalidInput, NotFound
from ..domain.models import Answer, Lesson, Step, TextPiece
from ..domain.ports import ChatModel, LessonRepository, PassageRepository
from ..utils.lesson_plan import lesson_count, make_plan
from ..utils.text import match_citations, number_passages, parse_json_object, title_from
from .document_service import DocumentService
from .usage_service import UsageService

LANGUAGES = {
    "en": "English",
    "hi": "Hindi",
    "hinglish": "Hinglish, which is everyday Hindi written in the Latin alphabet",
    "bn": "Bengali",
    "mr": "Marathi",
    "ta": "Tamil",
    "te": "Telugu",
    "es": "Spanish",
    "fr": "French",
    "de": "German",
}

PLAN_CHARS = 60_000  # how much text the AI sees when it plans


class LessonService:
    def __init__(
        self,
        documents: DocumentService,
        lessons: LessonRepository,
        passages: PassageRepository,
        chat: ChatModel,
        usage: UsageService,
    ):
        self._documents = documents
        self._lessons = lessons
        self._passages = passages
        self._chat = chat
        self._usage = usage

    def find_all(self, user_id: int, document_id: int, language: str) -> list[Lesson]:
        """Empty if no lessons are planned yet."""
        self._documents.get(user_id, document_id)
        return self._lessons.find_all(document_id, language)

    def plan(self, user_id: int, document_id: int, language: str) -> list[Lesson]:
        self._check_language(language)
        document = self._documents.get_ready(user_id, document_id)
        existing = self._lessons.find_all(document_id, language)
        if existing:
            return existing

        chars = max(120, min(1_000, PLAN_CHARS // document.page_count))
        pages = self._passages.sample_pages(user_id, document_id, chars)
        count = lesson_count(pages)
        suggested = None
        if count > 1:
            text = "\n\n".join(f"Page {page.page}: {page.opening}" for page in pages)
            instructions = prompts.PLAN.format(count=count, language=LANGUAGES[language])
            reply = self._chat.reply(instructions + text[: 2 * PLAN_CHARS], "Plan the lessons.")
            suggested = parse_json_object(reply).get("lessons")
        else:
            suggested = [{"title": title_from(document.filename), "first_page": pages[0].page}]
        self._lessons.create_plan(document_id, language, make_plan(suggested, pages))
        return self._lessons.find_all(document_id, language)

    def set_done(
        self, user_id: int, document_id: int, language: str, position: int, done: bool
    ) -> None:
        self._documents.get(user_id, document_id)
        if not self._lessons.set_done(document_id, language, position, done):
            raise NotFound("Lesson not found.")

    def write(
        self, user_id: int, document_id: int, language: str, position: int
    ) -> Iterator[Step | TextPiece | Lesson]:
        """Checks everything first, so errors come before the first piece of text."""
        lessons = self.find_all(user_id, document_id, language)
        if not 1 <= position <= len(lessons):
            raise NotFound("Lesson not found.")
        self._usage.take_question(user_id)
        return self._write(user_id, document_id, language, lessons, position)

    def _write(
        self, user_id: int, document_id: int, language: str, lessons: list[Lesson], position: int
    ) -> Iterator[Step | TextPiece | Lesson]:
        try:
            yield Step("writing")
            lesson = lessons[position - 1]
            following = lessons[position] if position < len(lessons) else None
            # A topic often ends on the page where the next one starts.
            last_page = following.first_page if following else lesson.last_page
            passages = self._passages.read(user_id, document_id, lesson.first_page, last_page)
            instructions = prompts.LESSON.format(
                language=LANGUAGES[language],
                position=position,
                total=len(lessons),
                title=lesson.title,
                next=f' The next lesson is "{following.title}", so leave that for later.'
                if following
                else "",
            )
            text = ""
            for piece in self._chat.stream(
                instructions + number_passages(passages), "Teach me this lesson."
            ):
                text += piece
                yield TextPiece(piece)
            if not text.strip():
                raise AIError("The AI didn't write anything. Try again.")
            text, sources = match_citations(text.strip(), passages)
            yield self._lessons.save(document_id, language, position, Answer(text, "pdf", sources))
        except Exception:
            self._usage.give_back(user_id)
            raise

    @staticmethod
    def _check_language(language: str) -> None:
        if language not in LANGUAGES:
            raise InvalidInput("This language isn't available.")
