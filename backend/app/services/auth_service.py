"""Signing up, logging in, and account changes."""
from ..domain.errors import Conflict, InvalidInput, NotLoggedIn, TooManyAttempts
from ..domain.models import User
from ..domain.ports import GoogleSignIn, SessionRepository, UserRepository
from ..utils.rate_limit import FailureLimiter
from ..utils.security import hash_password, hash_token, new_token, password_matches


class AuthService:
    def __init__(
        self,
        users: UserRepository,
        sessions: SessionRepository,
        google: GoogleSignIn,
        limiter: FailureLimiter,
        session_days: int,
    ):
        self._users = users
        self._sessions = sessions
        self._google = google
        self._limiter = limiter
        self._session_days = session_days

    # --- Sessions ---

    def start_session(self, user: User) -> str:
        """Returns the token for the cookie."""
        token = new_token()
        self._sessions.create(hash_token(token), user.id, self._session_days)
        return token

    def find_session_user(self, token: str | None) -> User | None:
        return self._sessions.find_user(hash_token(token)) if token else None

    def end_session(self, token: str | None) -> None:
        if token:
            self._sessions.delete(hash_token(token))

    # --- Email and password ---

    def sign_up(self, name: str, email: str, password: str) -> User:
        user = self._users.create(email, name, password_hash=hash_password(password))
        if user is None:
            raise Conflict("An account with this email already exists. Log in instead.")
        return user

    def log_in(self, email: str, password: str, ip: str) -> User:
        user = self._users.find_by_email(email)
        self._check_password(
            f"{ip} {email}",
            password,
            user and user.password_hash,
            NotLoggedIn("The email or password is wrong."),
        )
        return user

    def _check_password(
        self, key: str, password: str, password_hash: str | None, error: Exception
    ) -> None:
        if self._limiter.is_blocked(key):
            raise TooManyAttempts("Too many failed attempts. Wait 15 minutes and try again.")
        if not password_matches(password, password_hash):
            self._limiter.add_failure(key)
            raise error
        self._limiter.clear(key)

    # --- Google ---

    @property
    def google_client_id(self) -> str:
        return self._google.client_id

    def log_in_with_google(self, credential: str) -> User:
        """Logs in, or creates the account the first time."""
        profile = self._google.verify(credential)
        user = self._users.find_by_google_id(profile.id) or self._users.create(
            profile.email, profile.name, google_id=profile.id
        )
        if user is None:
            # Don't join the accounts automatically: we never checked who owns the email of a
            # password account, so it could have been made by someone else.
            raise Conflict(
                "This email already has an account with a password. "
                "Log in with it, then connect Google on the Account page."
            )
        return user

    def connect_google(self, user: User, credential: str) -> User:
        updated = self._users.connect_google(user.id, self._google.verify(credential).id)
        if updated is None:
            raise Conflict("This Google account is already used by another account.")
        return updated

    # --- Account ---

    def change_name(self, user: User, name: str) -> User:
        return self._users.update_name(user.id, name)

    def change_password(self, user: User, current: str, new: str, token: str) -> User:
        """Also logs out every other browser."""
        if user.has_password:
            self._check_password(
                f"change {user.id}",
                current,
                user.password_hash,
                InvalidInput("Your current password is wrong."),
            )
        updated = self._users.update_password(user.id, hash_password(new))
        self._sessions.delete_others(user.id, hash_token(token))
        return updated

    def delete_account(self, user: User, password: str) -> None:
        """Deletes the user with all PDFs and chats."""
        if user.has_password:
            self._check_password(
                f"change {user.id}",
                password,
                user.password_hash,
                InvalidInput("Your password is wrong."),
            )
        self._users.delete(user.id)
