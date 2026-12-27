"""Turns the AI's flashcards into a deck. The reply can be anything, so everything is checked."""
import re

from ..domain.models import Card

MOST_CARDS = 20
MOST_POINTS = 6
MOST_CHARS = 400  # more doesn't fit on a card


def _clean(value: object) -> str:
    """Cards show plain text, so Markdown and citations have to go."""
    if not isinstance(value, str):
        return ""
    text = re.sub(r"\s*\[\d+(?:\s*,\s*\d+)*\]", "", value)
    text = re.sub(r"\*\*|`", "", text)
    text = " ".join(text.split())
    if len(text) <= MOST_CHARS:
        return text
    return text[:MOST_CHARS].rsplit(" ", 1)[0] + "…"


def _list(value: object) -> list:
    return value if isinstance(value, list) else []


def read_deck(reply: dict) -> tuple[str, list[str], list[Card]]:
    """The title, the key points and the cards."""
    cards = [
        Card(front, back)
        for item in _list(reply.get("cards"))
        if isinstance(item, dict)
        and (front := _clean(item.get("front")))
        and (back := _clean(item.get("back")))
    ]
    points = [point for item in _list(reply.get("points")) if (point := _clean(item))]
    return _clean(reply.get("title"))[:120], points[:MOST_POINTS], cards[:MOST_CARDS]
