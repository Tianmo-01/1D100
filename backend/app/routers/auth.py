import hashlib
import hmac
import logging
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from pymysql.err import IntegrityError

from app.config import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    ADMIN_USERNAMES,
    EMAIL_CODE_DAILY_LIMIT,
    EMAIL_CODE_HOURLY_LIMIT,
    EMAIL_CODE_MAX_ATTEMPTS,
    EMAIL_CODE_RESEND_SECONDS,
    EMAIL_CODE_TTL_SECONDS,
    EMAIL_GLOBAL_DAILY_LIMIT,
    SECRET_KEY,
)
from app.db import get_db
from app.deps import get_current_user
from app.email import send_verification_email
from app.schemas import (
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    ResetPasswordRequest,
    SendEmailCodeRequest,
    SendEmailCodeResponse,
    UserOut,
)
from app.security import create_access_token, hash_password, verify_password

# 路由设计，自动归类到 /api/auth 上
router = APIRouter(prefix="/api/auth", tags=["auth"])
logger = logging.getLogger(__name__)

PURPOSE_REGISTER = "register"
PURPOSE_PASSWORD_RESET = "password_reset"


def normalize_email(email: str) -> str:
    return email.strip().lower()


def hash_code(email: str, purpose: str, code: str) -> str:
    payload = f"{email}:{purpose}:{code}".encode("utf-8")
    return hmac.new(
        SECRET_KEY.encode("utf-8"),
        payload,
        hashlib.sha256,
    ).hexdigest()


def issue_email_code(db, email: str, purpose: str) -> dict:
    """校验发送频率后生成验证码并发送，注册和找回密码共用。"""
    with db.cursor() as cur:
        # 1. 60 秒重发冷却
        cur.execute(
            """
            SELECT TIMESTAMPDIFF(SECOND, created_at, NOW()) AS elapsed
            FROM email_verification_codes
            WHERE email = %s AND purpose = %s
            ORDER BY id DESC
            LIMIT 1
            """,
            (email, purpose),
        )
        last = cur.fetchone()
        if last and last["elapsed"] < EMAIL_CODE_RESEND_SECONDS:
            wait = EMAIL_CODE_RESEND_SECONDS - last["elapsed"]
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                f"请 {wait} 秒后再试",
                headers={"Retry-After": str(wait)},
            )

        # 2. 同一邮箱同一用途的每小时 / 每天上限
        cur.execute(
            """
            SELECT
                COUNT(CASE WHEN created_at > NOW() - INTERVAL 1 HOUR THEN 1 END) AS hourly,
                COUNT(CASE WHEN created_at > NOW() - INTERVAL 1 DAY THEN 1 END) AS daily
            FROM email_verification_codes
            WHERE email = %s AND purpose = %s
            """,
            (email, purpose),
        )
        counts = cur.fetchone()
        if counts["hourly"] >= EMAIL_CODE_HOURLY_LIMIT:
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                "发送过于频繁，请稍后再试",
            )
        if counts["daily"] >= EMAIL_CODE_DAILY_LIMIT:
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                "今日发送次数已达上限",
            )

        # 3. 全局每日上限，保护 163 企业邮箱的发信额度
        cur.execute(
            """
            SELECT COUNT(*) AS total
            FROM email_verification_codes
            WHERE created_at > NOW() - INTERVAL 1 DAY
            """
        )
        total = cur.fetchone()["total"]
        if total >= EMAIL_GLOBAL_DAILY_LIMIT:
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                "今日邮件发送量已达上限",
            )

        # 4. 同一用途的旧验证码全部作废
        cur.execute(
            """
            UPDATE email_verification_codes
            SET consumed_at = NOW()
            WHERE email = %s
              AND purpose = %s
              AND consumed_at IS NULL
            """,
            (email, purpose),
        )

        # 5. 生成 6 位验证码，只存哈希
        code = f"{secrets.randbelow(1_000_000):06d}"
        cur.execute(
            """
            INSERT INTO email_verification_codes
                (email, purpose, code_hash, expires_at)
            VALUES (%s, %s, %s, TIMESTAMPADD(SECOND, %s, NOW()))
            """,
            (
                email,
                purpose,
                hash_code(email, purpose, code),
                EMAIL_CODE_TTL_SECONDS,
            ),
        )
        code_id = cur.lastrowid
        db.commit()

    try:
        send_verification_email(email, code, purpose)
    except Exception:
        logger.exception("发送验证码失败：%s（%s）", email, purpose)
        # 发信失败，删除这次验证码，允许用户立即重试
        with db.cursor() as cur:
            cur.execute(
                "DELETE FROM email_verification_codes WHERE id = %s",
                (code_id,),
            )
        db.commit()
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            "验证码发送失败，请稍后重试",
        )

    return {
        "expires_in": EMAIL_CODE_TTL_SECONDS,
        "resend_after": EMAIL_CODE_RESEND_SECONDS,
    }


def verify_email_code(db, email: str, purpose: str, code: str) -> int:
    """校验最新验证码，成功时返回验证码记录 id（行锁保持到事务结束）。"""
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT
                id,
                code_hash,
                attempts,
                consumed_at,
                expires_at > NOW() AS is_valid
            FROM email_verification_codes
            WHERE email = %s AND purpose = %s
            ORDER BY id DESC
            LIMIT 1
            FOR UPDATE
            """,
            (email, purpose),
        )
        record = cur.fetchone()

        if record is None or record["consumed_at"] is not None:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "验证码无效或已过期，请重新获取",
            )
        if not record["is_valid"]:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "验证码已过期，请重新获取",
            )
        if record["attempts"] >= EMAIL_CODE_MAX_ATTEMPTS:
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                "验证码尝试次数过多，请重新获取",
            )

        expected = hash_code(email, purpose, code)
        if not hmac.compare_digest(record["code_hash"], expected):
            cur.execute(
                """
                UPDATE email_verification_codes
                SET attempts = attempts + 1
                WHERE id = %s
                """,
                (record["id"],),
            )
            db.commit()
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "验证码错误",
            )

        return record["id"]


@router.post("/email-code", response_model=SendEmailCodeResponse)
def send_email_code(body: SendEmailCodeRequest, db=Depends(get_db)):
    email = normalize_email(body.email)

    with db.cursor() as cur:
        # 邮箱已注册就不能再发注册验证码
        cur.execute("SELECT id FROM users WHERE email = %s", (email,))
        if cur.fetchone():
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "该邮箱已被注册",
            )

    return issue_email_code(db, email, PURPOSE_REGISTER)


@router.post("/password-reset-code", response_model=SendEmailCodeResponse)
def send_password_reset_code(
    body: SendEmailCodeRequest,
    db=Depends(get_db),
):
    email = normalize_email(body.email)

    with db.cursor() as cur:
        # 只有已注册邮箱才能接收重置验证码
        cur.execute("SELECT id FROM users WHERE email = %s", (email,))
        if not cur.fetchone():
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                "该邮箱未注册",
            )

    return issue_email_code(db, email, PURPOSE_PASSWORD_RESET)


@router.post("/register", response_model=UserOut, status_code=201)
def register(body: RegisterRequest, db=Depends(get_db)):
    email = normalize_email(body.email)
    code_id = verify_email_code(db, email, PURPOSE_REGISTER, body.code)

    with db.cursor() as cur:
        # 验证码通过后再查重，避免无邮箱的人枚举用户名
        cur.execute(
            "SELECT id FROM users WHERE username = %s",
            (body.username,),
        )
        if cur.fetchone():
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "用户名已被占用",
            )

        cur.execute("SELECT id FROM users WHERE email = %s", (email,))
        if cur.fetchone():
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "该邮箱已被注册",
            )

        # 创建用户 + 标记验证码已使用，同一事务提交
        try:
            cur.execute(
                """
                INSERT INTO users
                    (username, email, email_verified_at, password_hash)
                VALUES (%s, %s, NOW(), %s)
                """,
                (
                    body.username,
                    email,
                    hash_password(body.password),
                ),
            )
            user_id = cur.lastrowid

            cur.execute(
                """
                UPDATE email_verification_codes
                SET consumed_at = NOW()
                WHERE id = %s
                """,
                (code_id,),
            )
            db.commit()
        except IntegrityError as e:
            db.rollback()
            if e.args and e.args[0] == 1062:
                raise HTTPException(
                    status.HTTP_409_CONFLICT,
                    "用户名或邮箱已被占用",
                )
            raise

        # 只返回安全字段
        cur.execute(
            """
            SELECT
                id,
                username,
                email,
                email_verified_at,
                `role`,
                last_login_at,
                created_at
            FROM users
            WHERE id = %s
            """,
            (user_id,),
        )
        return cur.fetchone()


@router.post("/password-reset", status_code=204)
def reset_password(body: ResetPasswordRequest, db=Depends(get_db)):
    email = normalize_email(body.email)
    code_id = verify_email_code(
        db,
        email,
        PURPOSE_PASSWORD_RESET,
        body.code,
    )

    with db.cursor() as cur:
        cur.execute(
            "UPDATE users SET password_hash = %s WHERE email = %s",
            (hash_password(body.new_password), email),
        )
        if cur.rowcount == 0:
            db.rollback()
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                "该邮箱未注册",
            )

        cur.execute(
            """
            UPDATE email_verification_codes
            SET consumed_at = NOW()
            WHERE id = %s
            """,
            (code_id,),
        )
    db.commit()


@router.post("/login", response_model=LoginResponse)
def login(body: LoginRequest, db=Depends(get_db)):
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT
                id,
                username,
                email,
                email_verified_at,
                password_hash,
                `role`,
                last_login_at,
                created_at
            FROM users
            WHERE username = %s
            """,
            (body.username,),
        )
        user = cur.fetchone()

    # 用户不存在和密码错误用同一句提示，防止枚举用户名
    if user is None or not verify_password(
        body.password,
        user["password_hash"],
    ):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "用户名或密码错误",
        )

    # 配置在 ADMIN_USERNAMES 中的账号，登录时自动提升为管理员。
    if user["username"].lower() in ADMIN_USERNAMES:
        user["role"] = "admin"

    with db.cursor() as cur:
        cur.execute(
            """
            UPDATE users
            SET `role` = %s, last_login_at = NOW()
            WHERE id = %s
            """,
            (user["role"], user["id"]),
        )
        cur.execute(
            "SELECT last_login_at FROM users WHERE id = %s",
            (user["id"],),
        )
        user["last_login_at"] = cur.fetchone()["last_login_at"]
    db.commit()

    token = create_access_token(user["id"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user["email"],
            "email_verified_at": user["email_verified_at"],
            "role": user["role"],
            "last_login_at": user["last_login_at"],
            "created_at": user["created_at"],
        },
    }


@router.get("/me", response_model=UserOut)
def me(current_user=Depends(get_current_user)):
    return current_user
