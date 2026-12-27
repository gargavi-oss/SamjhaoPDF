from datetime import datetime

from pydantic import BaseModel, ConfigDict

from ..domain.models import DocumentStatus


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    filename: str
    page_count: int
    status: DocumentStatus
    progress: int  # percent
    note: str | None  # why it is waiting or failed
    created_at: datetime
    studied_at: datetime | None
    lessons_total: int  # 0 until the lessons are planned
    lessons_done: int
