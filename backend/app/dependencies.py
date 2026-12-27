"""What controllers can ask for. FastAPI fills these in for every request.

A controller with a `user: CurrentUser` parameter only runs for logged-in users.
"""
from typing import Annotated

from fastapi import Cookie, Depends, Request

from .config import Settings
from .container import Container
from .domain.errors import NotLoggedIn
from .domain.models import User
from .services.auth_service import AuthService
from .services.chat_service import ChatService
from .services.document_service import DocumentService
from .services.flashcard_service import FlashcardService
from .services.lesson_service import LessonService
from .services.usage_service import UsageService

SESSION_COOKIE = "session"


def get_container(request: Request) -> Container:
    return request.app.state.container


InContainer = Annotated[Container, Depends(get_container)]


def get_settings(container: InContainer) -> Settings:
    return container.settings


def get_auth(container: InContainer) -> AuthService:
    return container.auth


def get_documents(container: InContainer) -> DocumentService:
    return container.documents


def get_chat(container: InContainer) -> ChatService:
    return container.chat


def get_lessons(container: InContainer) -> LessonService:
    return container.lessons


def get_flashcards(container: InContainer) -> FlashcardService:
    return container.flashcards


def get_usage(container: InContainer) -> UsageService:
    return container.usage


AppSettings = Annotated[Settings, Depends(get_settings)]
Auth = Annotated[AuthService, Depends(get_auth)]
Documents = Annotated[DocumentService, Depends(get_documents)]
Chat = Annotated[ChatService, Depends(get_chat)]
Lessons = Annotated[LessonService, Depends(get_lessons)]
Flashcards = Annotated[FlashcardService, Depends(get_flashcards)]
UsageLimits = Annotated[UsageService, Depends(get_usage)]
SessionToken = Annotated[str | None, Cookie(alias=SESSION_COOKIE)]


def get_current_user(auth: Auth, token: SessionToken = None) -> User:
    user = auth.find_session_user(token)
    if user is None:
        raise NotLoggedIn("Log in to continue.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
