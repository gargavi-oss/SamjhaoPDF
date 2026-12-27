"""SQL for users."""
from psycopg.errors import UniqueViolation

from ..domain.models import User
from .connection import PostgresRepository

COLUMNS = "id, email, name, password_hash, google_id"


class PostgresUserRepository(PostgresRepository):
    def find_by_email(self, email: str) -> User | None:
        return self._one(User, f"SELECT {COLUMNS} FROM users WHERE email = %s", (email,))

    def find_by_google_id(self, google_id: str) -> User | None:
        return self._one(User, f"SELECT {COLUMNS} FROM users WHERE google_id = %s", (google_id,))

    def create(
        self, email: str, name: str, password_hash: str | None = None, google_id: str | None = None
    ) -> User | None:
        try:
            return self._one(
                User,
                f"""INSERT INTO users (email, name, password_hash, google_id)
                    VALUES (%s, %s, %s, %s) RETURNING {COLUMNS}""",
                (email, name, password_hash, google_id),
            )
        except UniqueViolation:
            return None

    def update_name(self, user_id: int, name: str) -> User:
        return self._one(
            User, f"UPDATE users SET name = %s WHERE id = %s RETURNING {COLUMNS}", (name, user_id)
        )

    def update_password(self, user_id: int, password_hash: str) -> User:
        return self._one(
            User,
            f"UPDATE users SET password_hash = %s WHERE id = %s RETURNING {COLUMNS}",
            (password_hash, user_id),
        )

    def connect_google(self, user_id: int, google_id: str) -> User | None:
        try:
            return self._one(
                User,
                f"UPDATE users SET google_id = %s WHERE id = %s RETURNING {COLUMNS}",
                (google_id, user_id),
            )
        except UniqueViolation:
            return None

    def delete(self, user_id: int) -> None:
        self._run("DELETE FROM users WHERE id = %s", (user_id,))
