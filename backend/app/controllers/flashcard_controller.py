"""Takes requests about flashcards."""
from ..dependencies import CurrentUser, Flashcards
from ..schemas.flashcard import TopicIn


def list_decks(user: CurrentUser, flashcards: Flashcards):
    return flashcards.find_all(user.id)


def make_from_topic(body: TopicIn, user: CurrentUser, flashcards: Flashcards):
    return flashcards.from_topic(user.id, body.document_id, body.topic, body.language)


def make_from_lesson(
    document_id: int, language: str, position: int, user: CurrentUser, flashcards: Flashcards
):
    return flashcards.from_lesson(user.id, document_id, language, position)


def make_from_message(message_id: int, user: CurrentUser, flashcards: Flashcards):
    return flashcards.from_message(user.id, message_id)


def delete_deck(deck_id: int, user: CurrentUser, flashcards: Flashcards) -> None:
    flashcards.delete(user.id, deck_id)
