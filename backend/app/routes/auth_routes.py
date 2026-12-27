"""URLs for signing up, logging in and logging out."""
from fastapi import APIRouter

from ..controllers import auth_controller as controller
from ..schemas.auth import SessionOut, UserOut

router = APIRouter()

router.get("/session", response_model=SessionOut)(controller.get_session)
router.post("/signup", response_model=UserOut, status_code=201)(controller.sign_up)
router.post("/login", response_model=UserOut)(controller.log_in)
router.post("/google", response_model=UserOut)(controller.log_in_with_google)
router.post("/logout", status_code=204)(controller.log_out)
