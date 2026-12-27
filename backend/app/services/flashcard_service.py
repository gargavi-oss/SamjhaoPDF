"""Makes flashcards about a topic, a chat answer or a whole lesson, and keeps them."""
from ..agent import prompts
from ..agent.search import PassageFinder
from ..domain.errors import AIError, Conflict, InvalidInput, NotFound
from ..domain.models import Basis, Deck, NewDeck
from ..domain.ports import ChatModel, DeckRepository, MessageRepository
from ..utils.deck import read_deck
from ..utils.text import number_passages, parse_json_object
from .document_service import DocumentService
from .lesson_service import LANGUAGES, LessonService
from .usage_service import UsageService


class FlashcardService:
    def __init__(
        self,
        documents: DocumentService,
        lessons: LessonService,
        messages: MessageRepository,
        decks: DeckRepository,
        finder: PassageFinder,
        chat: ChatModel,
        usage: UsageService,
    ):
        self._documents = documents
        self._lessons = lessons
        self._messages = messages
        self._decks = decks
        self._finder = finder
        self._chat = chat
        self._usage = usage

    def find_all(self, user_id: int) -> list[Deck]:
        return self._decks.find_all(user_id)

    def delete(self, user_id: int, deck_id: int) -> None:
        if not self._decks.delete(user_id, deck_id):
            raise NotFound("Flashcards not found.")

    def from_lesson(self, user_id: int, document_id: int, language: str, position: int) -> Deck:
        lessons = self._lessons.find_all(user_id, document_id, language)
        if not 1 <= position <= len(lessons):
            raise NotFound("Lesson not found.")
        lesson = lessons[position - 1]
        if not lesson.content:
            raise Conflict("Open this lesson first. The flashcards are made from it.")
        origin = f"lesson:{document_id}:{language}:{position}"
        instructions = prompts.CARDS_FROM_TEXT.format(language=LANGUAGES[language])
        return self._make(
            user_id, document_id, origin, lesson.title, [("pdf", instructions + lesson.content)]
        )

    def from_message(self, user_id: int, message_id: int) -> Deck:
        message, document_id = self._messages.find_answer(user_id, message_id) or (None, None)
        if message is None:
            raise NotFound("Answer not found.")
        instructions = prompts.CARDS_FROM_TEXT.format(language="the language of the text")
        attempts = [(message.basis, instructions + message.content)]
        return self._make(user_id, document_id, f"message:{message_id}", "", attempts)

    def from_topic(
        self, user_id: int, document_id: int | None, topic: str, language: str
    ) -> Deck:
        if language not in LANGUAGES:
            raise InvalidInput("This language isn't available.")
        if document_id is not None:
            self._documents.get_ready(user_id, document_id)
        if self._finder.fits_whole(user_id, document_id):
            passages = self._finder.read_whole(user_id, document_id)
        else:
            passages = self._finder.search(user_id, document_id, topic)

        name = LANGUAGES[language]
        attempts = [("general", prompts.CARDS_FROM_KNOWLEDGE.format(language=name))]
        if passages:
            excerpts = prompts.CARDS_FROM_PDF.format(language=name) + number_passages(passages)
            attempts.insert(0, ("pdf", excerpts))
        origin = f"topic:{document_id or 'all'}:{language}:{topic.lower()}"
        return self._make(user_id, document_id, origin, topic, attempts)

    def _make(
        self,
        user_id: int,
        document_id: int | None,
        origin: str,
        title: str,
        attempts: list[tuple[Basis, str]],
    ) -> Deck:
        """Uses the first attempt that gives cards. No cards means: the topic isn't in there."""
        existing = self._decks.find_by_origin(user_id, origin)
        if existing:
            return existing
        self._usage.take_question(user_id)
        try:
            for basis, instructions in attempts:
                reply = self._chat.reply(instructions, title or "Make the flashcards.")
                suggested, points, cards = read_deck(parse_json_object(reply))
                if cards:
                    deck = NewDeck(origin, suggested or title or "Flashcards", basis, points, cards)
                    return self._decks.save(user_id, document_id, deck)
            raise AIError("The flashcards couldn't be made. Try again.")
        except Exception:
            self._usage.give_back(user_id)
            raise
