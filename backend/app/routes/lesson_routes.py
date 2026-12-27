"""URLs for the lessons of a PDF."""
from fastapi import APIRouter

from ..controllers import lesson_controller as controller
from ..schemas.chat import LessonOut

router = APIRouter()
LESSONS = "/{document_id}/lessons/{language}"

router.get(LESSONS, response_model=list[LessonOut])(controller.list_lessons)
router.post(LESSONS, response_model=list[LessonOut])(controller.plan_lessons)
router.post(LESSONS + "/{position}")(controller.write_lesson)
router.put(LESSONS + "/{position}/done", status_code=204)(controller.set_done)
