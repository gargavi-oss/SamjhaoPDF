"""SQL for flashcards."""
from dataclasses import asdict

from psycopg.types.json import Jsonb

from ..domain.models import Deck, NewDeck
from .connection import PostgresRepository

COLUMNS = "id, document_id, title, basis, points, cards, created_at"


class PostgresDeckRepository(PostgresRepository):
    def find_all(self, user_id: int) -> list[Deck]:
        return self._all(
            Deck, f"SELECT {COLUMNS} FROM decks WHERE user_id = %s ORDER BY id DESC", (user_id,)
        )

    def find_by_origin(self, user_id: int, origin: str) -> Deck | None:
        return self._one(
            Deck,
            f"SELECT {COLUMNS} FROM decks WHERE user_id = %s AND origin = %s",
            (user_id, origin),
        )

    def save(self, user_id: int, document_id: int | None, deck: NewDeck) -> Deck:
        # Two clicks at the same time end up with one deck.
        return self._one(
            Deck,
            f"""INSERT INTO decks (user_id, document_id, origin, title, basis, points, cards)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (user_id, origin) DO UPDATE SET origin = EXCLUDED.origin
                RETURNING {COLUMNS}""",
            (
                user_id,
                document_id,
                deck.origin,
                deck.title,
                deck.basis,
                Jsonb(deck.points),
                Jsonb([asdict(card) for card in deck.cards]),
            ),
        )

    def delete(self, user_id: int, deck_id: int) -> bool:
        return self._run("DELETE FROM decks WHERE user_id = %s AND id = %s", (user_id, deck_id)) > 0
