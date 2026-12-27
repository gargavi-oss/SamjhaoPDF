"""Sends an answer to the browser while it is being written, one JSON object per line."""
import json
import logging
from collections.abc import Iterator

from fastapi.responses import StreamingResponse
from pydantic import TypeAdapter

from ..domain.errors import AppError
from ..domain.models import Lesson, Message, Step, TextPiece
from ..schemas.chat import LessonOut, MessageOut

logger = logging.getLogger("uvicorn.error")

RESULTS = {Message: TypeAdapter(MessageOut), Lesson: TypeAdapter(LessonOut)}


def _to_json(event: Step | TextPiece | Message | Lesson) -> dict:
    if isinstance(event, Step):
        return {"type": "step", "step": event.name}
    if isinstance(event, TextPiece):
        return {"type": "text", "text": event.text}
    schema = RESULTS[type(event)]
    result = schema.validate_python(event, from_attributes=True)
    return {"type": "done", "result": schema.dump_python(result, mode="json")}


def stream_events(events: Iterator) -> StreamingResponse:
    def lines() -> Iterator[str]:
        # The status code is already sent, so an error has to travel as a line too.
        try:
            for event in events:
                yield json.dumps(_to_json(event)) + "\n"
        except AppError as exc:
            yield json.dumps({"type": "error", "detail": exc.message}) + "\n"
        except Exception:
            logger.exception("An answer stopped halfway")
            yield json.dumps({"type": "error", "detail": "Something went wrong. Try again."}) + "\n"

    return StreamingResponse(
        lines(),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )
