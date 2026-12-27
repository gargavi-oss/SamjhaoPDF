"""SQL for login sessions."""
from ..domain.models import User
from .connection import PostgresRepository


class PostgresSessionRepository(PostgresRepository):
    def create(self, token_hash: str, user_id: int, days: int) -> None:
        self._run("DELETE FROM sessions WHERE expires_at < now()")
        self._run(
            """INSERT INTO sessions (token_hash, user_id, expires_at)
               VALUES (%s, %s, now() + make_interval(days => %s))""",
            (token_hash, user_id, days),
        )

    def find_user(self, token_hash: str) -> User | None:
        return self._one(
            User,
            """SELECT users.id, email, name, password_hash, google_id
               FROM users JOIN sessions ON sessions.user_id = users.id
               WHERE sessions.token_hash = %s AND sessions.expires_at > now()""",
            (token_hash,),
        )

    def delete(self, token_hash: str) -> None:
        self._run("DELETE FROM sessions WHERE token_hash = %s", (token_hash,))

    def delete_others(self, user_id: int, keep_token_hash: str) -> None:
        self._run(
            "DELETE FROM sessions WHERE user_id = %s AND token_hash <> %s",
            (user_id, keep_token_hash),
        )
