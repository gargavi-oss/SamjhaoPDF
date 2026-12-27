"""Takes requests about the user's PDFs."""
from fastapi import UploadFile

from ..dependencies import CurrentUser, Documents


def list_documents(user: CurrentUser, documents: Documents):
    return documents.list(user.id)


def upload_document(file: UploadFile, user: CurrentUser, documents: Documents):
    return documents.add(user.id, file.filename or "document.pdf", file.file.read())


def retry_document(document_id: int, user: CurrentUser, documents: Documents):
    return documents.retry(user.id, document_id)


def delete_document(document_id: int, user: CurrentUser, documents: Documents) -> None:
    documents.delete(user.id, document_id)
