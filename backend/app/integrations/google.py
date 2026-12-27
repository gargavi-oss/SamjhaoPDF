"""Adapter for Google sign-in."""
from google.auth.exceptions import GoogleAuthError, TransportError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from ..domain.errors import InvalidInput, NotLoggedIn, ServiceUnavailable
from ..domain.models import GoogleProfile


class GoogleIdentity:
    def __init__(self, client_id: str):
        self.client_id = client_id

    def verify(self, credential: str) -> GoogleProfile:
        if not self.client_id:
            raise InvalidInput("Google sign-in isn't set up.")
        try:
            # Checks the signature, the expiry date, and that the token was made for this app.
            claims = id_token.verify_oauth2_token(
                credential, google_requests.Request(), self.client_id
            )
        except TransportError as exc:
            raise ServiceUnavailable("Can't reach Google right now. Try again.") from exc
        except (ValueError, GoogleAuthError) as exc:
            raise NotLoggedIn("Google sign-in failed. Try again.") from exc
        if not claims.get("email_verified"):
            raise NotLoggedIn("Verify your email address with Google first.")

        email = claims["email"].lower()
        return GoogleProfile(
            id=claims["sub"], email=email, name=(claims.get("name") or email.split("@")[0])[:80]
        )
