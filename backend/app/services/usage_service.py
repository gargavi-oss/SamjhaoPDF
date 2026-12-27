"""What a user can still do today."""
from collections.abc import Callable

from ..domain.errors import LimitReached
from ..domain.models import Usage
from ..domain.ports import UsageRepository


class UsageService:
    def __init__(
        self,
        usage: UsageRepository,
        count_pdfs: Callable[[int], int],
        pdf_limit: int,
        questions_per_day: int,
    ):
        self._usage = usage
        self._count_pdfs = count_pdfs
        self._pdf_limit = pdf_limit
        self._questions_per_day = questions_per_day

    def summary(self, user_id: int) -> Usage:
        return Usage(
            pdfs=self._count_pdfs(user_id),
            pdf_limit=self._pdf_limit,
            questions_today=self._usage.questions_today(user_id),
            questions_per_day=self._questions_per_day,
        )

    def take_question(self, user_id: int) -> None:
        if not self._usage.take_question(user_id, self._questions_per_day):
            raise LimitReached(
                f"You've used your {self._questions_per_day} questions for today. Come back tomorrow."
            )

    def give_back(self, user_id: int) -> None:
        """For a question that got no answer."""
        self._usage.give_back(user_id)
