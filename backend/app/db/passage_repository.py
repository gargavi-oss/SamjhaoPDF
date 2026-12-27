"""SQL for passages: saving them, and the search. The table is called "chunks"."""
from pgvector import HalfVector
from psycopg.errors import ForeignKeyViolation
from psycopg.rows import class_row

from ..domain.errors import DocumentGone
from ..domain.models import IngestJob, PageSample, Passage, PendingPassage
from .connection import PostgresRepository

# Two searches run together. Meaning finds "ending the lease" for "how do I move out"; words find
# names, codes and numbers. A passage scores by its place in both lists (reciprocal rank fusion).
SEARCH = """
WITH by_meaning AS (
    {by_meaning}
),
words AS (
    -- Any of the words may match, not only all of them
    SELECT replace(plainto_tsquery('english', %(query)s)::text, '&', '|')::tsquery AS q
),
by_words AS (
    SELECT id, row_number() OVER (ORDER BY score DESC) AS place FROM (
        SELECT id, ts_rank_cd(search, q) AS score FROM chunks, words
        WHERE {scope} AND search @@ q
        ORDER BY score DESC LIMIT 40) AS matches
),
best AS (
    SELECT id, sum(1.0 / (60 + place)) AS score
    FROM (SELECT * FROM by_meaning UNION ALL SELECT * FROM by_words) AS both_lists
    GROUP BY id ORDER BY score DESC LIMIT %(limit)s
)
SELECT chunks.document_id, documents.filename, chunks.page, chunks.content
FROM best
JOIN chunks ON chunks.id = best.id
JOIN documents ON documents.id = chunks.document_id
ORDER BY best.score DESC
"""

BY_MEANING = """SELECT id, row_number() OVER (ORDER BY distance) AS place FROM (
        SELECT id, embedding <=> %(embedding)s AS distance FROM chunks
        WHERE {scope} AND embedding IS NOT NULL
        ORDER BY embedding <=> %(embedding)s LIMIT 40) AS nearest"""
NO_MEANING = "SELECT 0::bigint AS id, 0::bigint AS place WHERE FALSE"  # no embedding: words only


class PostgresPassageRepository(PostgresRepository):
    def save_page(self, job: IngestJob, page: int, texts: list[str], title: str) -> None:
        """Also remembers that the page is done, so a restart continues after it."""
        try:
            with self._pool.connection() as conn:
                with conn.cursor() as cur:
                    cur.executemany(
                        """INSERT INTO chunks (user_id, document_id, page, content, search)
                           VALUES (%s, %s, %s, %s, to_tsvector('english', %s))""",
                        [(job.user_id, job.id, page, text, f"{title} {text}") for text in texts],
                    )
                conn.execute("UPDATE documents SET pages_done = %s WHERE id = %s", (page, job.id))
        except ForeignKeyViolation as exc:
            raise DocumentGone from exc

    def count(self, document_id: int) -> tuple[int, int]:
        with self._pool.connection() as conn:
            row = conn.execute(
                "SELECT count(embedding) AS done, count(*) AS total FROM chunks WHERE document_id = %s",
                (document_id,),
            ).fetchone()
            return row["done"], row["total"]

    def next_without_embedding(self, document_id: int, limit: int) -> list[PendingPassage]:
        return self._all(
            PendingPassage,
            """SELECT id, content FROM chunks
               WHERE document_id = %s AND embedding IS NULL ORDER BY id LIMIT %s""",
            (document_id, limit),
        )

    def save_embeddings(self, passage_ids: list[int], embeddings: list[list[float]]) -> None:
        with self._pool.connection() as conn, conn.cursor() as cur:
            cur.executemany(
                "UPDATE chunks SET embedding = %s WHERE id = %s",
                [(HalfVector(e), i) for i, e in zip(passage_ids, embeddings, strict=True)],
            )

    def search(
        self, user_id: int, document_id: int | None, query: str, embedding: list[float] | None, limit: int
    ) -> list[Passage]:
        scope = "user_id = %(user)s"
        if document_id is not None:
            scope += " AND document_id = %(document)s"
        params = {
            "user": user_id,
            "document": document_id,
            "embedding": embedding and HalfVector(embedding),
            "query": query,
            "limit": limit,
        }
        by_meaning = BY_MEANING.format(scope=scope) if embedding else NO_MEANING
        sql = SEARCH.format(scope=scope, by_meaning=by_meaning)
        with self._pool.connection() as conn:
            # Keep looking until enough of this user's passages are found, not just anyone's.
            conn.execute("SET LOCAL hnsw.iterative_scan = strict_order")
            conn.execute("SET LOCAL hnsw.ef_search = 100")
            cursor = conn.cursor(row_factory=class_row(Passage))
            return cursor.execute(sql, params).fetchall()

    def characters(self, user_id: int, document_id: int) -> int:
        with self._pool.connection() as conn:
            row = conn.execute(
                """SELECT coalesce(sum(length(content)), 0) AS n FROM chunks
                   WHERE user_id = %s AND document_id = %s""",
                (user_id, document_id),
            ).fetchone()
            return row["n"]

    def read(self, user_id: int, document_id: int, first_page: int, last_page: int) -> list[Passage]:
        return self._all(
            Passage,
            """SELECT document_id, filename, page, content
               FROM chunks JOIN documents ON documents.id = chunks.document_id
               WHERE chunks.user_id = %s AND document_id = %s AND page BETWEEN %s AND %s
               ORDER BY page, chunks.id""",
            (user_id, document_id, first_page, last_page),
        )

    def sample_pages(self, user_id: int, document_id: int, chars: int) -> list[PageSample]:
        return self._all(
            PageSample,
            """SELECT page, left(string_agg(content, ' ' ORDER BY id), %s) AS opening,
                      sum(length(content))::int AS chars
               FROM chunks WHERE user_id = %s AND document_id = %s GROUP BY page ORDER BY page""",
            (chars, user_id, document_id),
        )

    def overview(self, user_id: int, document_id: int, limit: int) -> list[Passage]:
        return self._all(
            Passage,
            """SELECT document_id, filename, page, content FROM (
                   SELECT chunks.*, documents.filename,
                          row_number() OVER (ORDER BY page, chunks.id) AS place,
                          count(*) OVER () AS total
                   FROM chunks JOIN documents ON documents.id = chunks.document_id
                   WHERE chunks.user_id = %(user)s AND document_id = %(document)s) AS ordered
               WHERE (place - 1) %% ceil(total::numeric / %(limit)s)::int = 0
               ORDER BY place""",
            {"user": user_id, "document": document_id, "limit": limit},
        )
