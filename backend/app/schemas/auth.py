from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, StringConstraints

Email = Annotated[EmailStr, AfterValidator(str.lower)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
NewPassword = Annotated[str, Field(min_length=8, max_length=128)]


class SignupIn(BaseModel):
    name: Name
    email: Email
    password: NewPassword


class LoginIn(BaseModel):
    email: Email
    password: str = Field(max_length=128)


class GoogleIn(BaseModel):
    credential: str = Field(max_length=5000)


class NameIn(BaseModel):
    name: Name


class PasswordIn(BaseModel):
    current_password: str = Field(default="", max_length=128)
    new_password: NewPassword


class DeleteAccountIn(BaseModel):
    password: str = Field(default="", max_length=128)


class UsageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    pdfs: int
    pdf_limit: int
    questions_today: int
    questions_per_day: int


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    name: str
    has_password: bool
    has_google: bool


class SessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user: UserOut | None
    google_client_id: str  # empty if Google sign-in is off
    pdf_limit: int
    questions_per_day: int
