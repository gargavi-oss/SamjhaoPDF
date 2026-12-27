from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints

from ..domain.models import Basis


class QuestionIn(BaseModel):
    question: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)
    ]


class Source(BaseModel):
    document_id: int | None = None  # None in answers from before the knowledge base
    filename: str | None = None
    page: int
    content: str | None  # None after the PDF was deleted


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: Literal["user", "assistant"]
    content: str
    sources: list[Source]
    basis: Basis


class LessonOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    position: int
    title: str
    first_page: int
    last_page: int
    content: str | None  # None until it is written
    done: bool
    sources: list[Source]


class DoneIn(BaseModel):
    done: bool
