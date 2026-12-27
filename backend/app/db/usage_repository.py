"""SQL for counting questions."""
from .connection import PostgresRepository


class PostgresUsageRepository(PostgresRepository):
    def questions_today(self, user_id: int) -> int:
        with self._pool.connection() as conn:
            row = conn.execute(
                "SELECT questions FROM usage WHERE user_id = %s AND day = current_date", (user_id,)
            ).fetchone()
            return row["questions"] if row else 0

    def take_question(self, user_id: int, limit: int) -> bool:
        """One statement, so two questions at the same moment can't both take the last place."""
        return limit > 0 and bool(
            self._run(
                """INSERT INTO usage (user_id, questions) VALUES (%s, 1)
                   ON CONFLICT (user_id, day) DO UPDATE SET questions = usage.questions + 1
                   WHERE usage.questions < %s""",
                (user_id, limit),
            )
        )

    def give_back(self, user_id: int) -> None:
        self._run(
            """UPDATE usage SET questions = questions - 1
               WHERE user_id = %s AND day = current_date AND questions > 0""",
            (user_id,),
        )
