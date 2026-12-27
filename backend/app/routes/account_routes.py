"""URLs for the logged-in user's account."""
from fastapi import APIRouter

from ..controllers import account_controller as controller
from ..schemas.auth import UsageOut, UserOut

router = APIRouter()

router.put("/name", response_model=UserOut)(controller.change_name)
router.put("/password", response_model=UserOut)(controller.change_password)
router.put("/google", response_model=UserOut)(controller.connect_google)
router.get("/usage", response_model=UsageOut)(controller.get_usage)
router.post("/delete", status_code=204)(controller.delete_account)
