"""Adapter for an embedding model from Hugging Face that runs on this computer.

The model is downloaded once. After that it needs no internet, no key, and has no daily limit.
"""
import logging
import math
from threading import Lock

from ..domain.errors import AIError, AIUnavailable

logger = logging.getLogger("uvicorn.error")


class LocalEmbedder:
    batch_size = 16

    def __init__(self, model: str, dim: int):
        self._name = model
        self._dim = dim
        self._model = None
        self._lock = Lock()  # one at a time: the worker and the questions share the model

    def prepare(self) -> None:
        """Load the model before the first question needs it."""
        try:
            with self._lock:
                self._load()
        except AIUnavailable as exc:
            logger.warning(exc.message)

    def embed_passages(self, texts: list[str]) -> list[list[float]]:
        return self._encode("encode_document", texts)

    def embed_question(self, text: str) -> list[float]:
        return self._encode("encode_query", [text])[0]

    def _encode(self, method: str, texts: list[str]) -> list[list[float]]:
        with self._lock:
            model = self._load()
            try:
                vectors = getattr(model, method)(texts, batch_size=self.batch_size).tolist()
            except RuntimeError as exc:  # for example, not enough memory
                raise AIError(f"The search model stopped: {exc}") from exc
        if not all(math.isfinite(sum(vector)) for vector in vectors):
            raise AIError("The search model returned broken numbers.")
        return vectors

    def _load(self):
        if self._model is None:
            # Imported here because it takes seconds, and the API version doesn't need it.
            import torch
            from sentence_transformers import SentenceTransformer

            device = next(
                (d for d, on in (("cuda", torch.cuda.is_available()),
                                 ("mps", torch.backends.mps.is_available())) if on),
                "cpu",
            )
            logger.info("Loading %s on %s. The first time, it is downloaded.", self._name, device)
            try:
                self._model = SentenceTransformer(
                    self._name,
                    device=device,
                    truncate_dim=self._dim,
                    model_kwargs={"dtype": torch.float32 if device == "cpu" else torch.float16},
                )
            except Exception as exc:  # the libraries raise many kinds of errors here
                logger.warning("Loading the model failed: %s", exc)
                raise AIUnavailable(
                    "Can't load the search model. Check your internet connection."
                ) from exc
            self._model.max_seq_length = 1024  # longer than any passage, and saves memory
            logger.info("The search model is ready.")
        return self._model
