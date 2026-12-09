import hashlib
import hmac
import logging
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from pymysql.err import IntegrityError

from app.config import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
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
    SendEmailCodeRequest,
    SendEmailCodeResponse,
    UserOut,
)
from app.security import create_access_token, hash_password, verify_password

# 路由设计，自动归类到 /api/auth 上
router = APIRouter(prefix="/api/auth", tags=["auth"])
logger = logging.getLogger(__name__)


def normalize_email(email: str) -> str:
    return email.strip().lower()


def hash_code(email: str, purpose: str, code: str) -> str:
    payload = f"{email}:{purpose}:{code}".encode("utf-8")
    return hmac.new(
        SECRET_KEY.encode("utf-8"),
        payload,
        hashlib.sha256,
    ).hexdigest()


@router.post("/email-code", response_model=SendEmailCodeResponse)
def send_email_code(body: SendEmailCodeRequest, db=Depends(get_db)):
    email = normalize_email(body.email)

    with db.cursor() as cur:
        # 1. 邮箱已注册就不能再发注册验证码
        cur.execute("SELECT id FROM users WHERE email = %s", (email,))
        if cur.fetchone():
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "该邮箱已被注册",
            )

        # 2. 60 秒重发冷却
        cur.execute(
            """
            SELECT TIMESTAMPDIFF(SECOND, created_at, NOW()) AS elapsed
            FROM email_verification_codes
            WHERE email = %s AND purpose = 'register'
            ORDER BY id DESC
            LIMIT 1
            """,
            (email,),
        )
        last = cur.fetchone()
        if last and last["elapsed"] < EMAIL_CODE_RESEND_SECONDS:
            wait = EMAIL_CODE_RESEND_SECONDS - last["elapsed"]
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                f"请 {wait} 秒后再试",
                headers={"Retry-After": str(wait)},
            )

        # 3. 每小时 / 每天上限
        cur.execute(
            """
            SELECT
                COUNT(CASE WHEN created_at > NOW() - INTERVAL 1 HOUR THEN 1 END) AS hourly,
                COUNT(CASE WHEN created_at > NOW() - INTERVAL 1 DAY THEN 1 END) AS daily
            FROM email_verification_codes
            WHERE email = %s AND purpose = 'register'
            """,
            (email,),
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

        # 全局每日上限，保护 163 企业邮箱的发信额度
        cur.execute(
            """
            SELECT COUNT(*) AS total
            FROM email_verification_codes
            WHERE purpose = 'register'
              AND created_at > NOW() - INTERVAL 1 DAY
            """
        )
        total = cur.fetchone()["total"]
        if total >= EMAIL_GLOBAL_DAILY_LIMIT:
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                "今日注册邮件发送量已达上限",
            )

        # 4. 旧验证码全部作废
        cur.execute(
            """
            UPDATE email_verification_codes
            SET consumed_at = NOW()
            WHERE email = %s
              AND purpose = 'register'
              AND consumed_at IS NULL
            """,
            (email,),
        )

        # 5. 生成 6 位验证码，只存哈希
        code = f"{secrets.randbelow(1_000_000):06d}"
        cur.execute(
            """
            INSERT INTO email_verification_codes
                (email, purpose, code_hash, expires_at)
            VALUES (%s, 'register', %s, TIMESTAMPADD(SECOND, %s, NOW()))
            """,
            (
                email,
                hash_code(email, "register", code),
                EMAIL_CODE_TTL_SECONDS,
            ),
        )
        code_id = cur.lastrowid
        db.commit()

    try:
        send_verification_email(email, code)
    except Exception:
        logger.exception("发送注册验证码失败：%s", email)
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


@router.post("/register", response_model=UserOut, status_code=201)
def register(body: RegisterRequest, db=Depends(get_db)):
    email = normalize_email(body.email)

    with db.cursor() as cur:
        # 1. 锁住最新一条验证码，防止并发重复使用
        cur.execute(
            """
            SELECT
                id,
                code_hash,
                attempts,
                consumed_at,
                expires_at > NOW() AS is_valid
            FROM email_verification_codes
            WHERE email = %s AND purpose = 'register'
            ORDER BY id DESC
            LIMIT 1
            FOR UPDATE
            """,
            (email,),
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

        # 2. 校验验证码
        expected = hash_code(email, "register", body.code)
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

        # 3. 验证码通过后再查重，避免无邮箱的人枚举用户名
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

        # 4. 创建用户 + 标记验证码已使用，同一事务提交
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
                (record["id"],),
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

        # 5. 只返回安全字段
        cur.execute(
            """
            SELECT id, username, email, email_verified_at, created_at
            FROM users
            WHERE id = %s
            """,
            (user_id,),
        )
        return cur.fetchone()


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
            "created_at": user["created_at"],
        },
    }


@router.get("/me", response_model=UserOut)
def me(current_user=Depends(get_current_user)):
    return current_user
