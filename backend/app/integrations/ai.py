"""Adapter for the AI that writes. The only file that knows the OpenAI library.

It works with Gemini, Gemma, Cloudflare, Groq and any other API in the OpenAI format.
"""
import base64
import logging
from collections.abc import Iterable, Iterator
from contextlib import contextmanager

import openai

from ..domain.errors import AIError, AIRateLimited, AIUnavailable
from ..domain.models import Turn

logger = logging.getLogger("uvicorn.error")

READ_PAGE = """Write down all text in this image of a document page, in reading order.
Write tables as Markdown tables. Describe each chart or picture that carries information in one
or two sentences, with its numbers. Don't add comments. If the page is blank, reply with BLANK."""

THOUGHTS = ("<thought>", "<think>")  # some open models write down their thinking first


@contextmanager
def _translate_errors() -> Iterator[None]:
    try:
        yield
    except openai.RateLimitError as exc:
        raise AIRateLimited(
            "You've reached the AI's free limit. Wait a minute, or until tomorrow if it keeps happening."
        ) from exc
    except openai.APITimeoutError as exc:
        raise AIUnavailable("The AI took too long to answer. Try again.") from exc
    except openai.APIConnectionError as exc:
        raise AIUnavailable("Can't reach the AI. Check your internet connection.") from exc
    except openai.OpenAIError as exc:
        raise AIError(f"The AI returned an error: {exc}") from exc


def skip_thoughts(pieces: Iterable[str]) -> Iterator[str]:
    """Leave out a <thought>...</thought> block at the start of a reply."""
    start, writing = "", False
    for piece in pieces:
        if writing:
            yield piece
            continue
        start = (start + piece).lstrip()
        if any(tag.startswith(start) for tag in THOUGHTS):
            continue  # too short to tell
        tag = next((tag for tag in THOUGHTS if start.startswith(tag)), None)
        if tag:
            _, closed, start = start.partition(tag.replace("<", "</"))
            if not closed:
                start = _ + closed
                continue
            start = start.lstrip()
        if start:
            writing = True
            yield start


class OpenAICompatibleChat:
    """Implements ChatModel and ImageReader."""

    def __init__(self, base_url: str, api_key: str, model: str, retries: int):
        self._model = model
        self._client = openai.OpenAI(
            base_url=base_url, api_key=api_key, timeout=90, max_retries=retries
        )

    def stream(self, instructions: str, message: str, history: list[Turn] = ()) -> Iterator[str]:
        yield from self._complete(
            [
                {"role": "system", "content": instructions},
                *({"role": turn.role, "content": turn.content} for turn in history),
                {"role": "user", "content": message},
            ]
        )

    def reply(self, instructions: str, message: str, history: list[Turn] = ()) -> str:
        return "".join(self.stream(instructions, message, history)).strip()

    def read_page_image(self, jpeg: bytes) -> str:
        image = "data:image/jpeg;base64," + base64.b64encode(jpeg).decode()
        parts = [
            {"type": "text", "text": READ_PAGE},
            {"type": "image_url", "image_url": {"url": image}},
        ]
        text = "".join(self._complete([{"role": "user", "content": parts}])).strip()
        return "" if text == "BLANK" else text

    def _complete(self, messages: list[dict]) -> Iterator[str]:
        with _translate_errors():
            chunks = self._client.chat.completions.create(
                model=self._model, messages=messages, stream=True
            )
            yield from skip_thoughts(
                chunk.choices[0].delta.content
                for chunk in chunks
                if chunk.choices and chunk.choices[0].delta.content
            )


class ChatWithBackup:
    """Uses a second model when the first one is busy (Decorator pattern)."""

    def __init__(self, first: OpenAICompatibleChat, backup: OpenAICompatibleChat):
        self._first = first
        self._backup = backup

    def stream(self, instructions: str, message: str, history: list[Turn] = ()) -> Iterator[str]:
        started = False
        try:
            for piece in self._first.stream(instructions, message, history):
                started = True
                yield piece
        except AIError as exc:
            if started:
                raise  # half of the text is already on the screen
            logger.warning("Using the backup model: %s", exc)
            yield from self._backup.stream(instructions, message, history)

    def reply(self, instructions: str, message: str, history: list[Turn] = ()) -> str:
        return "".join(self.stream(instructions, message, history)).strip()

    def read_page_image(self, jpeg: bytes) -> str:
        try:
            return self._first.read_page_image(jpeg)
        except AIError as exc:
            logger.warning("Using the backup model: %s", exc)
            return self._backup.read_page_image(jpeg)


class OpenAICompatibleEmbedder:
    """Embeddings from a cloud API."""

    batch_size = 50

    def __init__(self, base_url: str, api_key: str, model: str):
        self._model = model
        self._client = openai.OpenAI(base_url=base_url, api_key=api_key, timeout=60, max_retries=2)
        # Qwen's model finds more when a question is introduced like this (see its model card).
        self._question_prefix = (
            "Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:"
            if "qwen3-embedding" in model.lower()
            else ""
        )

    def prepare(self) -> None:
        """Nothing to load. LocalEmbedder has something to do here."""

    def embed_passages(self, texts: list[str]) -> list[list[float]]:
        return self._embed(self._client, texts)

    def embed_question(self, text: str) -> list[float]:
        # Someone is waiting. If this fails, the search goes on by words.
        quick = self._client.with_options(timeout=5, max_retries=0)
        return self._embed(quick, [self._question_prefix + text])[0]

    def _embed(self, client: openai.OpenAI, texts: list[str]) -> list[list[float]]:
        with _translate_errors():
            response = client.embeddings.create(
                model=self._model, input=texts, encoding_format="float"
            )
        return [item.embedding for item in response.data]
