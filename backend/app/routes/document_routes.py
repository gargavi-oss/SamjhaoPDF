"""URLs for documents. Each one points to a controller function."""
from fastapi import APIRouter

from ..controllers import document_controller as controller
from ..schemas.document import DocumentOut

router = APIRouter()

router.get("", response_model=list[DocumentOut])(controller.list_documents)
router.post("", response_model=DocumentOut, status_code=201)(controller.upload_document)
router.post("/{document_id}/retry", response_model=DocumentOut)(controller.retry_document)
router.delete("/{document_id}", status_code=204)(controller.delete_document)
