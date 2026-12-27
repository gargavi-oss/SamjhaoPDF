"""Serves the built frontend, so that one server is enough online."""
from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope

ONE_YEAR = "public, max-age=31536000, immutable"


class FrontendFiles(StaticFiles):
    def __init__(self, directory: str):
        super().__init__(directory=directory, html=True)

    async def get_response(self, path: str, scope: Scope) -> Response:
        try:
            response = await super().get_response(path, scope)
        except HTTPException as exc:
            is_page = exc.status_code == 404 and "." not in path.rsplit("/", 1)[-1]
            if not is_page or path.startswith("api/"):
                raise
            # An address such as /documents/5 only exists in the browser. React shows the page.
            response = await super().get_response("index.html", scope)
        # The names of the files in assets/ change with their content.
        is_asset = path.startswith("assets/")
        response.headers["Cache-Control"] = ONE_YEAR if is_asset else "no-cache"
        return response
