"""PostgreSQL connection pool, table setup, and the base class of the repositories."""
from pathlib import Path
from typing import TypeVar

import psycopg
from pgvector.psycopg import register_vector
from psycopg.rows import class_row, dict_row
from psycopg_pool import ConnectionPool

T = TypeVar("T")


def create_pool(url: str) -> ConnectionPool:
    return ConnectionPool(
        url,
        open=False,
        kwargs={"row_factory": dict_row},
        configure=register_vector,
        check=ConnectionPool.check_connection,  # a hosted database may have closed it meanwhile
    )


def create_tables(url: str, embed_model: str, embed_dim: int) -> None:
    # The extension must exist before the pool registers the vector type.
    schema = (Path(__file__).parent / "schema.sql").read_text()
    with psycopg.connect(url) as conn:
        conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
        conn.execute("ALTER EXTENSION vector UPDATE")
        conn.execute(schema.replace("EMBED_DIM", str(embed_dim)))
        _use_embedding_model(conn, embed_model, embed_dim)


def _use_embedding_model(conn: psycopg.Connection, model: str, dim: int) -> None:
    """Vectors from two models can't be compared. After a change, the worker makes new ones from
    the saved text. Until then, the search goes by words, so everything keeps working."""
    wanted = f"{model} {dim}"
    row = conn.execute("SELECT value FROM app_state WHERE key = 'embedding'").fetchone()
    if row and row[0] == wanted:
        return
    conn.execute("DROP INDEX IF EXISTS chunks_embedding_idx")
    conn.execute(f"ALTER TABLE chunks ALTER COLUMN embedding TYPE HALFVEC({int(dim)}) USING NULL")
    conn.execute("CREATE INDEX chunks_embedding_idx ON chunks USING hnsw (embedding halfvec_cosine_ops)")
    conn.execute("UPDATE documents SET indexed = FALSE")
    conn.execute(
        """INSERT INTO app_state VALUES ('embedding', %s)
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value""",
        (wanted,),
    )


class PostgresRepository:
    def __init__(self, pool: ConnectionPool):
        self._pool = pool

    def _one(self, model: type[T], sql: str, params: tuple | dict = ()) -> T | None:
        with self._pool.connection() as conn:
            return conn.cursor(row_factory=class_row(model)).execute(sql, params).fetchone()

    def _all(self, model: type[T], sql: str, params: tuple | dict = ()) -> list[T]:
        with self._pool.connection() as conn:
            return conn.cursor(row_factory=class_row(model)).execute(sql, params).fetchall()

    def _run(self, sql: str, params: tuple | dict = ()) -> int:
        """Returns how many rows changed."""
        with self._pool.connection() as conn:
            return conn.execute(sql, params).rowcount
