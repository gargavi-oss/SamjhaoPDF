"""SQL for chat messages. document_id is NULL for the chat about all PDFs."""
from dataclasses import asdict

from psycopg.rows import class_row
from psycopg.types.json import Jsonb

from ..domain.models import Answer, Message
from .connection import PostgresRepository

COLUMNS = "id, role, content, sources, basis"


class PostgresMessageRepository(PostgresRepository):
    def find(self, user_id: int, document_id: int | None) -> list[Message]:
        return self._all(
            Message,
            f"""SELECT {COLUMNS} FROM messages
                WHERE user_id = %s AND document_id IS NOT DISTINCT FROM %s ORDER BY id""",
            (user_id, document_id),
        )

    def find_answer(self, user_id: int, message_id: int) -> tuple[Message, int | None] | None:
        with self._pool.connection() as conn:
            row = conn.execute(
                f"""SELECT {COLUMNS}, document_id FROM messages
                    WHERE user_id = %s AND id = %s AND role = 'assistant'""",
                (user_id, message_id),
            ).fetchone()
        if row is None:
            return None
        document_id = row.pop("document_id")
        return Message(**row), document_id

    def save_exchange(
        self, user_id: int, document_id: int | None, question: str, answer: Answer
    ) -> Message:
        """Save the question and the answer together. Returns the answer."""
        sources = Jsonb([asdict(passage) for passage in answer.sources])
        with self._pool.connection() as conn:
            conn.execute(
                """INSERT INTO messages (user_id, document_id, role, content)
                   VALUES (%s, %s, 'user', %s)""",
                (user_id, document_id, question),
            )
            cursor = conn.cursor(row_factory=class_row(Message))
            return cursor.execute(
                f"""INSERT INTO messages (user_id, document_id, role, content, sources, basis)
                    VALUES (%s, %s, 'assistant', %s, %s, %s) RETURNING {COLUMNS}""",
                (user_id, document_id, answer.text, sources, answer.basis),
            ).fetchone()
