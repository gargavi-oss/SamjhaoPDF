"""The user's PDFs. Reading them happens in ingest_service."""
import hashlib
from collections.abc import Callable

from ..domain.errors import Conflict, FileTooLarge, LimitReached, NotFound
from ..domain.models import Document
from ..domain.ports import DocumentRepository, PdfReader


class DocumentService:
    def __init__(
        self,
        documents: DocumentRepository,
        pdf_reader: PdfReader,
        on_new_work: Callable[[], None],
        max_upload_mb: int,
        pdf_limit: int,
    ):
        self._documents = documents
        self._pdf_reader = pdf_reader
        self._on_new_work = on_new_work  # tells the worker, without knowing the worker
        self._max_upload_mb = max_upload_mb
        self._pdf_limit = pdf_limit

    def list(self, user_id: int) -> list[Document]:
        return self._documents.find_all(user_id)

    def get(self, user_id: int, document_id: int) -> Document:
        """Someone else's document gives the same error as one that doesn't exist."""
        document = self._documents.find(user_id, document_id)
        if document is None:
            raise NotFound("PDF not found.")
        return document

    def get_ready(self, user_id: int, document_id: int) -> Document:
        document = self.get(user_id, document_id)
        if document.status != "ready":
            raise Conflict("This PDF is still being read. Try again when it's ready.")
        return document

    def count(self, user_id: int) -> int:
        return self._documents.count_all(user_id)

    def add(self, user_id: int, filename: str, content: bytes) -> Document:
        if len(content) > self._max_upload_mb * 1024 * 1024:
            raise FileTooLarge(f"The PDF is larger than {self._max_upload_mb} MB.")
        if self._documents.count_all(user_id) >= self._pdf_limit:
            raise LimitReached(f"You've reached the limit of {self._pdf_limit:,} PDFs.")
        page_count = self._pdf_reader.count_pages(content)
        content_hash = hashlib.sha256(content).hexdigest()
        document = self._documents.create(user_id, filename, page_count, content_hash, content)
        if document is None:
            raise Conflict("You already uploaded this PDF.")
        self._on_new_work()
        return document

    def retry(self, user_id: int, document_id: int) -> Document:
        document = self._documents.retry(user_id, document_id)
        if document is None:
            raise NotFound("PDF not found, or it doesn't need another try.")
        self._on_new_work()
        return document

    def delete(self, user_id: int, document_id: int) -> None:
        if not self._documents.delete(user_id, document_id):
            raise NotFound("PDF not found.")
