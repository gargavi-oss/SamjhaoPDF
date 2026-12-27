"""Takes requests about the lessons of a PDF."""
from ..dependencies import CurrentUser, Lessons
from ..schemas.chat import DoneIn
from .streaming import stream_events


def list_lessons(document_id: int, language: str, user: CurrentUser, lessons: Lessons):
    return lessons.find_all(user.id, document_id, language)


def plan_lessons(document_id: int, language: str, user: CurrentUser, lessons: Lessons):
    return lessons.plan(user.id, document_id, language)


def write_lesson(
    document_id: int, language: str, position: int, user: CurrentUser, lessons: Lessons
):
    return stream_events(lessons.write(user.id, document_id, language, position))


def set_done(
    document_id: int,
    language: str,
    position: int,
    body: DoneIn,
    user: CurrentUser,
    lessons: Lessons,
) -> None:
    lessons.set_done(user.id, document_id, language, position, body.done)
