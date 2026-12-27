"""Takes requests to change the logged-in user's account."""
from fastapi import Response

from ..dependencies import SESSION_COOKIE, Auth, CurrentUser, SessionToken, UsageLimits
from ..schemas.auth import DeleteAccountIn, GoogleIn, NameIn, PasswordIn


def change_name(body: NameIn, user: CurrentUser, auth: Auth):
    return auth.change_name(user, body.name)


def change_password(body: PasswordIn, user: CurrentUser, auth: Auth, token: SessionToken = None):
    return auth.change_password(user, body.current_password, body.new_password, token or "")


def connect_google(body: GoogleIn, user: CurrentUser, auth: Auth):
    return auth.connect_google(user, body.credential)


def get_usage(user: CurrentUser, usage: UsageLimits):
    return usage.summary(user.id)


def delete_account(body: DeleteAccountIn, user: CurrentUser, auth: Auth, response: Response) -> None:
    auth.delete_account(user, body.password)
    response.delete_cookie(SESSION_COOKIE)
