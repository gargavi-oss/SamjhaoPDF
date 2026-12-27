"""URLs for the chat of one document."""
from fastapi import APIRouter

from ..controllers import chat_controller as controller
from ..schemas.chat import MessageOut

router = APIRouter()

router.get("/{document_id}/messages", response_model=list[MessageOut])(controller.list_messages)
router.post("/{document_id}/messages")(controller.ask)
