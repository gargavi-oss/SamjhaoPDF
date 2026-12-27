"""URLs for flashcards. A set of cards is called a deck."""
from fastapi import APIRouter

from ..controllers import flashcard_controller as controller
from ..schemas.flashcard import DeckOut

router = APIRouter()

router.get("", response_model=list[DeckOut])(controller.list_decks)
router.post("/topic", response_model=DeckOut)(controller.make_from_topic)
router.post("/lesson/{document_id}/{language}/{position}", response_model=DeckOut)(
    controller.make_from_lesson
)
router.post("/message/{message_id}", response_model=DeckOut)(controller.make_from_message)
router.delete("/{deck_id}", status_code=204)(controller.delete_deck)
