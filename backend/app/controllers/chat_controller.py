"""Takes chat requests, about one PDF or about the whole library."""
from ..dependencies import Chat, CurrentUser
from ..schemas.chat import QuestionIn
from .streaming import stream_events


def list_messages(document_id: int, user: CurrentUser, chat: Chat):
    return chat.list(user.id, document_id)


def ask(document_id: int, body: QuestionIn, user: CurrentUser, chat: Chat):
    return stream_events(chat.ask(user.id, document_id, body.question))


def list_library_messages(user: CurrentUser, chat: Chat):
    return chat.list(user.id, None)


def ask_library(body: QuestionIn, user: CurrentUser, chat: Chat):
    return stream_events(chat.ask(user.id, None, body.question))
