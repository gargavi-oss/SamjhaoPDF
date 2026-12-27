"""URLs for the chat about all of the user's PDFs."""
from fastapi import APIRouter

from ..controllers import chat_controller as controller
from ..schemas.chat import MessageOut

router = APIRouter()

router.get("/messages", response_model=list[MessageOut])(controller.list_library_messages)
router.post("/messages")(controller.ask_library)
