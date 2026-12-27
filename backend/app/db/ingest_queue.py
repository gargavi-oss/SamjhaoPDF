"""SQL for the queue of documents that the worker still has to read."""
from ..domain.models import IngestJob
from .connection import PostgresRepository


class PostgresIngestQueue(PostgresRepository):
    def requeue_interrupted(self) -> None:
        """Documents that were being read when the server stopped."""
        self._run("UPDATE documents SET status = 'queued' WHERE status = 'processing'")

    def claim_next(self) -> IngestJob | None:
        """Take the oldest waiting document."""
        return self._one(
            IngestJob,
            """UPDATE documents SET status = 'processing', note = NULL
               WHERE id = (SELECT id FROM documents WHERE status = 'queued'
                           ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED)
               RETURNING id, user_id, filename, page_count, pages_done, attempts""",
        )

    def get_file(self, document_id: int) -> bytes | None:
        with self._pool.connection() as conn:
            row = conn.execute(
                "SELECT content FROM document_files WHERE document_id = %s", (document_id,)
            ).fetchone()
            return row and row["content"]

    def set_progress(self, document_id: int, progress: int) -> None:
        self._run("UPDATE documents SET progress = %s WHERE id = %s", (progress, document_id))

    def put_back(self, document_id: int, note: str | None, attempts: int) -> None:
        self._run(
            "UPDATE documents SET status = 'queued', note = %s, attempts = %s WHERE id = %s",
            (note, attempts, document_id),
        )

    def mark_failed(self, document_id: int, note: str) -> None:
        self._run(
            "UPDATE documents SET status = 'failed', note = %s WHERE id = %s", (note, document_id)
        )

    def mark_ready(self, document_id: int) -> None:
        """The PDF itself isn't needed any more, so it is removed."""
        with self._pool.connection() as conn:
            conn.execute(
                """UPDATE documents SET status = 'ready', progress = 100, note = NULL, indexed = FALSE
                   WHERE id = %s""",
                (document_id,),
            )
            conn.execute("DELETE FROM document_files WHERE document_id = %s", (document_id,))

    def next_to_index(self) -> IngestJob | None:
        """The newest one first: that is what the user is looking at."""
        return self._one(
            IngestJob,
            """SELECT id, user_id, filename, page_count, pages_done, attempts FROM documents
               WHERE NOT indexed AND status = 'ready' AND user_id IS NOT NULL
               ORDER BY id DESC LIMIT 1""",
        )

    def mark_indexed(self, document_id: int) -> None:
        self._run("UPDATE documents SET indexed = TRUE WHERE id = %s", (document_id,))
