from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class SendEmailCodeRequest(BaseModel):
    email: EmailStr


class SendEmailCodeResponse(BaseModel):
    expires_in: int
    resend_after: int


class RegisterRequest(BaseModel):
    username: str = Field(min_length=1, max_length=32, pattern=r"^[\w\u4e00-\u9fa5]+$")
    email: EmailStr
    code: str = Field(min_length=6, max_length=6, pattern=r"^[0-9]{6}$")
    password: str = Field(min_length=8, max_length=128)


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    code: str = Field(min_length=6, max_length=6, pattern=r"^[0-9]{6}$")
    new_password: str = Field(min_length=8, max_length=128)


class UserOut(BaseModel):
    id: int
    username: str
    email: str | None = None
    email_verified_at: datetime | None = None
    role: str = "user"
    last_login_at: datetime | None = None
    created_at: datetime


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=32)
    password: str = Field(min_length=1, max_length=128)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int          # 秒
    user: UserOut


class ProfileStats(BaseModel):
    hosted: int
    joined: int
    finished: int
    total_minutes: int


class ProfileOverview(BaseModel):
    stats: ProfileStats


class AdminUserOut(BaseModel):
    id: int
    username: str
    email: str | None = None
    role: str
    created_at: datetime


class AdminUserPage(BaseModel):
    items: list[AdminUserOut]
    total: int
    page: int
    page_size: int
