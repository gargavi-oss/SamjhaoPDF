"""Takes sign-up and log-in requests, and sets the session cookie."""
from fastapi import Request, Response

from ..config import Settings
from ..dependencies import SESSION_COOKIE, AppSettings, Auth, SessionToken
from ..domain.models import User
from ..schemas.auth import GoogleIn, LoginIn, SessionOut, SignupIn
from ..services.auth_service import AuthService


def get_session(auth: Auth, settings: AppSettings, token: SessionToken = None):
    return SessionOut(
        user=auth.find_session_user(token),
        google_client_id=auth.google_client_id,
        pdf_limit=settings.pdf_limit,
        questions_per_day=settings.questions_per_day,
    )


def sign_up(body: SignupIn, response: Response, auth: Auth, settings: AppSettings):
    user = auth.sign_up(body.name, body.email, body.password)
    return _start_session(user, response, auth, settings)


def log_in(body: LoginIn, request: Request, response: Response, auth: Auth, settings: AppSettings):
    user = auth.log_in(body.email, body.password, request.client.host if request.client else "")
    return _start_session(user, response, auth, settings)


def log_in_with_google(body: GoogleIn, response: Response, auth: Auth, settings: AppSettings):
    return _start_session(auth.log_in_with_google(body.credential), response, auth, settings)


def log_out(response: Response, auth: Auth, token: SessionToken = None) -> None:
    auth.end_session(token)
    response.delete_cookie(SESSION_COOKIE)


def _start_session(user: User, response: Response, auth: AuthService, settings: Settings) -> User:
    response.set_cookie(
        SESSION_COOKIE,
        auth.start_session(user),
        max_age=settings.session_days * 24 * 60 * 60,
        httponly=True,  # JavaScript can't read it
        samesite="lax",  # other websites can't send requests with it
        secure=settings.cookie_secure,
    )
    return user
