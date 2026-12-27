"""SQL for a user's documents. Every query is limited to that user."""
from psycopg.errors import UniqueViolation
from psycopg.rows import class_row

from ..domain.models import Document
from .connection import PostgresRepository

COLUMNS = "id, filename, page_count, status, progress, note, created_at, studied_at"
# With the progress in the language that the student is furthest in.
WITH_PROGRESS = f"""
    SELECT {COLUMNS}, coalesce(best.total, 0) AS lessons_total, coalesce(best.done, 0) AS lessons_done
    FROM documents LEFT JOIN LATERAL (
        SELECT count(*) AS total, count(*) FILTER (WHERE done) AS done FROM lessons
        WHERE document_id = documents.id GROUP BY language ORDER BY 2 DESC, 1 DESC LIMIT 1
    ) AS best ON TRUE"""


class PostgresDocumentRepository(PostgresRepository):
    def count_all(self, user_id: int) -> int:
        with self._pool.connection() as conn:
            row = conn.execute(
                "SELECT count(*) AS n FROM documents WHERE user_id = %s", (user_id,)
            ).fetchone()
            return row["n"]

    def find_all(self, user_id: int) -> list[Document]:
        return self._all(
            Document,
            f"{WITH_PROGRESS} WHERE user_id = %s ORDER BY id DESC",
            (user_id,),
        )

    def find(self, user_id: int, document_id: int) -> Document | None:
        return self._one(
            Document,
            f"{WITH_PROGRESS} WHERE id = %s AND user_id = %s",
            (document_id, user_id),
        )

    def create(
        self, user_id: int, filename: str, page_count: int, content_hash: str, content: bytes
    ) -> Document | None:
        try:
            with self._pool.connection() as conn:
                document = (
                    conn.cursor(row_factory=class_row(Document))
                    .execute(
                        f"""INSERT INTO documents
                                (user_id, filename, page_count, content_hash, status, progress)
                            VALUES (%s, %s, %s, %s, 'queued', 0) RETURNING {COLUMNS}""",
                        (user_id, filename, page_count, content_hash),
                    )
                    .fetchone()
                )
                conn.execute(
                    "INSERT INTO document_files (document_id, content) VALUES (%s, %s)",
                    (document.id, content),
                )
                return document
        except UniqueViolation:
            return None

    def retry(self, user_id: int, document_id: int) -> Document | None:
        return self._one(
            Document,
            f"""UPDATE documents SET status = 'queued', attempts = 0, note = NULL
                WHERE id = %s AND user_id = %s AND status = 'failed' RETURNING {COLUMNS}""",
            (document_id, user_id),
        )

    def delete(self, user_id: int, document_id: int) -> bool:
        """Its passages and chat go too (ON DELETE CASCADE in schema.sql)."""
        with self._pool.connection() as conn:
            # Answers in the chat about all PDFs keep their page numbers, but lose the quoted text.
            conn.execute(
                """UPDATE messages SET sources = (
                       SELECT jsonb_agg(
                           CASE WHEN (source->>'document_id')::bigint = %(document)s
                                THEN source || '{"content": null}' ELSE source END
                           ORDER BY position)
                       FROM jsonb_array_elements(sources) WITH ORDINALITY AS t(source, position))
                   WHERE user_id = %(user)s AND document_id IS NULL
                     AND sources @> jsonb_build_array(
                         jsonb_build_object('document_id', %(document)s::bigint))""",
                {"user": user_id, "document": document_id},
            )
            result = conn.execute(
                "DELETE FROM documents WHERE id = %s AND user_id = %s", (document_id, user_id)
            )
            return result.rowcount > 0
