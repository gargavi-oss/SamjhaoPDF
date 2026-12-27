"""Reads uploaded PDFs in the background and adds them to the knowledge base.

Two kinds of work, and reading always goes first:
1. Read: get the text out of a new PDF. After this the user can learn from it and ask questions.
2. Index: turn its passages into vectors, so that the search understands meaning as well as words.

Every page and batch is saved as soon as it is done, so the work continues where it stopped after a
restart, or when a free limit runs out.
"""
import logging
import time
from threading import Event, Thread

from ..domain.errors import AIError, AIRateLimited, AIUnavailable, AppError, DocumentGone, InvalidInput
from ..domain.models import IngestJob
from ..domain.ports import Embedder, IngestQueue, PassageRepository, PdfReader
from ..utils.chunker import Chunker
from ..utils.text import title_from

logger = logging.getLogger("uvicorn.error")

LONGEST_PAUSE = 30 * 60
MAX_ATTEMPTS = 5


class IngestWorker:
    def __init__(
        self,
        queue: IngestQueue,
        passages: PassageRepository,
        pdf_reader: PdfReader,
        chunker: Chunker,
        embedder: Embedder,
        embed_dim: int,
        first_pause: float = 60,  # seconds to wait after the AI says no
    ):
        self._queue = queue
        self._passages = passages
        self._pdf_reader = pdf_reader
        self._chunker = chunker
        self._embedder = embedder
        self._embed_dim = embed_dim
        self._first_pause = first_pause

        self._pause = first_pause
        self._index_again_at = 0.0
        self._stopping = Event()
        self._new_work = Event()
        self._thread: Thread | None = None

    # --- The background thread ---

    def start(self) -> None:
        self._queue.requeue_interrupted()
        self._thread = Thread(target=self._run, name="ingest", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stopping.set()
        self._new_work.set()
        if self._thread:
            self._thread.join(timeout=5)

    def wake(self) -> None:
        self._new_work.set()

    def _run(self) -> None:
        while not self._stopping.is_set():
            try:
                self._new_work.clear()
                if not self.process_next():
                    self._new_work.wait(timeout=self._idle_seconds())
            except Exception:  # for example, the database is restarting
                if not self._stopping.is_set():
                    logger.exception("The PDF worker had a problem. Trying again in 10 seconds.")
                    self._stopping.wait(10)

    def _idle_seconds(self) -> float:
        """New PDFs wake the worker, so it doesn't have to ask the database all the time. That lets
        databases that sleep when nobody uses them, such as Neon, fall asleep."""
        until_next_try = self._index_again_at - time.monotonic()
        return max(1, until_next_try) if until_next_try > 0 else 60 * 60

    def process_next(self) -> bool:
        """One PDF to read, or one batch to index. False if there is nothing to do now."""
        return self._read_next() or self._index_next()

    # --- 1. Read ---

    def _read_next(self) -> bool:
        job = self._queue.claim_next()
        if job is None:
            return False
        try:
            self._read_pages(job)
            if self._stopping.is_set():
                self._queue.put_back(job.id, None, job.attempts)
            else:
                self._queue.mark_ready(job.id)
        except DocumentGone:
            pass
        except AIError as exc:  # only scanned pages need the AI
            self._wait_for_ai(job, exc)
        except AppError as exc:
            self._queue.mark_failed(job.id, exc.message)
        except Exception:
            logger.exception("Couldn't read document %s", job.id)
            self._queue.mark_failed(job.id, "Something went wrong while reading this PDF.")
        return True

    def _read_pages(self, job: IngestJob) -> None:
        first = job.pages_done + 1
        if first <= job.page_count:
            content = self._queue.get_file(job.id)
            if content is None:
                raise DocumentGone
            title = title_from(job.filename)
            with self._pdf_reader.open(content, first) as pages:
                for number, page in enumerate(pages, start=first):
                    self._passages.save_page(job, number, self._chunker.split(page), title)
                    self._queue.set_progress(job.id, 100 * number // job.page_count)
                    if self._stopping.is_set():
                        return
        if self._passages.count(job.id)[1] == 0:
            raise InvalidInput("No text was found in this PDF.")

    def _wait_for_ai(self, job: IngestJob, exc: AIError) -> None:
        attempts = job.attempts
        if isinstance(exc, AIRateLimited):
            note = "Waiting for the AI's free limit. It continues by itself."
        elif isinstance(exc, AIUnavailable):
            note = f"{exc.message} It tries again by itself."
        else:
            logger.warning("AI error for document %s: %s", job.id, exc)
            attempts += 1
            note = "The AI had a problem. Trying again soon."
            if attempts >= MAX_ATTEMPTS:
                self._queue.mark_failed(job.id, "The AI couldn't process this PDF.")
                return
        self._queue.put_back(job.id, note, attempts)
        self._stopping.wait(self._next_pause())

    def _next_pause(self) -> float:
        pause = self._pause
        self._pause = min(self._pause * 2, LONGEST_PAUSE)
        return pause

    # --- 2. Index ---

    def _index_next(self) -> bool:
        if time.monotonic() < self._index_again_at:
            return False
        job = self._queue.next_to_index()
        if job is None:
            return False
        batch = self._passages.next_without_embedding(job.id, self._embedder.batch_size)
        if not batch:
            self._queue.mark_indexed(job.id)
            return True

        title = title_from(job.filename)
        try:
            # The title tells similar passages from different PDFs apart.
            embeddings = self._embedder.embed_passages([f"{title}\n\n{p.content}" for p in batch])
        except AIError as exc:
            # Nobody has to wait for this: until it works, the search goes by words.
            pause = self._next_pause()
            logger.warning("Indexing continues in %.0f seconds: %s", pause, exc)
            self._index_again_at = time.monotonic() + pause
            return False
        if len(embeddings[0]) != self._embed_dim:
            logger.error(
                "The embedding model returns %s numbers, but EMBED_DIM is %s. Change backend/.env.",
                len(embeddings[0]),
                self._embed_dim,
            )
            self._index_again_at = time.monotonic() + LONGEST_PAUSE
            return False
        self._passages.save_embeddings([p.id for p in batch], embeddings)
        self._pause = self._first_pause
        return True
