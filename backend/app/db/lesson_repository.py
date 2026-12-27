"""SQL for lessons."""
from dataclasses import asdict

from psycopg.types.json import Jsonb

from ..domain.models import Answer, Lesson, LessonPlan
from .connection import PostgresRepository

COLUMNS = "position, title, first_page, last_page, content, sources, done"


class PostgresLessonRepository(PostgresRepository):
    def find_all(self, document_id: int, language: str) -> list[Lesson]:
        return self._all(
            Lesson,
            f"""SELECT {COLUMNS} FROM lessons
                WHERE document_id = %s AND language = %s ORDER BY position""",
            (document_id, language),
        )

    def create_plan(self, document_id: int, language: str, plan: list[LessonPlan]) -> None:
        with self._pool.connection() as conn:
            # Two tabs may plan at the same time. The lock lets the second one see the first plan.
            conn.execute("SELECT 1 FROM documents WHERE id = %s FOR UPDATE", (document_id,))
            if conn.execute(
                "SELECT 1 FROM lessons WHERE document_id = %s AND language = %s LIMIT 1",
                (document_id, language),
            ).fetchone():
                return
            with conn.cursor() as cur:
                cur.executemany(
                    """INSERT INTO lessons
                           (document_id, language, position, title, first_page, last_page)
                       VALUES (%s, %s, %s, %s, %s, %s)""",
                    [
                        (document_id, language, position, p.title, p.first_page, p.last_page)
                        for position, p in enumerate(plan, 1)
                    ],
                )

    def save(self, document_id: int, language: str, position: int, answer: Answer) -> Lesson:
        sources = Jsonb([asdict(passage) for passage in answer.sources])
        self._studied(document_id)
        return self._one(
            Lesson,
            f"""UPDATE lessons SET content = %s, sources = %s
                WHERE document_id = %s AND language = %s AND position = %s RETURNING {COLUMNS}""",
            (answer.text, sources, document_id, language, position),
        )

    def set_done(self, document_id: int, language: str, position: int, done: bool) -> bool:
        self._studied(document_id)
        return self._run(
            "UPDATE lessons SET done = %s WHERE document_id = %s AND language = %s AND position = %s",
            (done, document_id, language, position),
        ) > 0

    def _studied(self, document_id: int) -> None:
        self._run("UPDATE documents SET studied_at = now() WHERE id = %s", (document_id,))
