"""Everything that can go wrong. The messages are written for the user.

middleware/error_handler.py decides which HTTP status each one gets.
"""


class AppError(Exception):
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class InvalidInput(AppError):
    pass


class FileTooLarge(AppError):
    pass


class NotLoggedIn(AppError):
    pass


class NotFound(AppError):
    pass


class Conflict(AppError):
    pass


class TooManyAttempts(AppError):
    pass


class LimitReached(AppError):
    """The user has used up their plan."""


class ServiceUnavailable(AppError):
    """Something we depend on, such as Google, can't be reached."""


class AIError(AppError):
    """The AI provider answered with an error."""


class AIRateLimited(AIError):
    pass


class AIUnavailable(AIError):
    pass


class DocumentGone(Exception):
    """The user deleted a document while the worker was reading it."""
