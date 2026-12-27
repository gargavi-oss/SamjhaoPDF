"""Logs how long each request took."""
import logging
import time

from fastapi import Request

logger = logging.getLogger("uvicorn.error")  # prints with uvicorn's own messages


async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    seconds = time.perf_counter() - start
    logger.info(
        "%s %s -> %s in %.2fs", request.method, request.url.path, response.status_code, seconds
    )
    return response
