"""Turns errors into JSON the frontend can show: {"detail": "..."}"""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from ..domain import errors

STATUS_CODES = {
    errors.InvalidInput: 400,
    errors.NotLoggedIn: 401,
    errors.NotFound: 404,
    errors.Conflict: 409,
    errors.FileTooLarge: 413,
    errors.TooManyAttempts: 429,
    errors.LimitReached: 429,
    errors.ServiceUnavailable: 502,
    errors.AIError: 502,
}

FIELD_MESSAGES = {
    "email": "Enter a valid email address.",
    "password": "Use a password of 8 to 128 characters.",
    "new_password": "Use a password of 8 to 128 characters.",
    "name": "Enter your name, up to 80 characters.",
    "topic": "Enter a topic of up to 200 characters.",
    "question": "Enter a question of up to 2,000 characters.",
}


def handle_app_error(request: Request, exc: errors.AppError) -> JSONResponse:
    status = next((STATUS_CODES[c] for c in type(exc).__mro__ if c in STATUS_CODES), 500)
    return JSONResponse({"detail": exc.message}, status_code=status)


def handle_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    field = exc.errors()[0]["loc"][-1]
    detail = FIELD_MESSAGES.get(field, "Something in this request isn't valid.")
    return JSONResponse({"detail": detail}, status_code=422)


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(errors.AppError, handle_app_error)
    app.add_exception_handler(RequestValidationError, handle_validation_error)
