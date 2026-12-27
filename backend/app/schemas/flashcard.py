from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints

from ..domain.models import Basis


class TopicIn(BaseModel):
    document_id: int | None = None  # None searches all of the user's PDFs
    topic: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    language: str


class CardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    front: str
    back: str


class DeckOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    document_id: int | None
    title: str
    basis: Basis
    points: list[str]
    cards: list[CardOut]
    created_at: datetime
