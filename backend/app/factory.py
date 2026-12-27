"""Creates the web app around a container. The tests call it with a container of fakes."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from starlette.middleware.gzip import GZipMiddleware

from .container import Container
from .frontend import FrontendFiles
from .middleware.error_handler import register_error_handlers
from .middleware.request_logger import log_requests
from .routes import (
    account_routes,
    auth_routes,
    chat_routes,
    document_routes,
    flashcard_routes,
    lesson_routes,
    library_routes,
)


def create_app(container: Container) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        container.start()
        yield
        container.stop()

    app = FastAPI(title="SamjhaoPDF", lifespan=lifespan)
    app.state.container = container

    app.middleware("http")(log_requests)
    register_error_handlers(app)

    app.include_router(auth_routes.router, prefix="/api/auth", tags=["auth"])
    app.include_router(account_routes.router, prefix="/api/account", tags=["account"])
    app.include_router(document_routes.router, prefix="/api/documents", tags=["documents"])
    app.include_router(chat_routes.router, prefix="/api/documents", tags=["chat"])
    app.include_router(lesson_routes.router, prefix="/api/documents", tags=["lessons"])
    app.include_router(library_routes.router, prefix="/api/library", tags=["library"])
    app.include_router(flashcard_routes.router, prefix="/api/flashcards", tags=["flashcards"])

    @app.get("/api/health", include_in_schema=False)
    def health() -> dict:
        """For the host, to see that the app runs. It doesn't wake up the database."""
        return {"status": "ok"}

    if container.settings.frontend_dir:
        files = FrontendFiles(container.settings.frontend_dir)
        app.mount("/", GZipMiddleware(files))  # last: /api comes first
    return app
