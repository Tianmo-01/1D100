import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.getenv("SECRET_KEY", "")
if not SECRET_KEY:
    raise RuntimeError("缺少 SECRET_KEY，请在 backend/.env 中配置")

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

MYSQL_HOST = os.getenv("MYSQL_HOST", "127.0.0.1")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
MYSQL_USER = os.getenv("MYSQL_USER", "d100")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "d100")

# ===== 邮件配置 =====
EMAIL_BACKEND = os.getenv("EMAIL_BACKEND", "console").strip().lower()

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.qiye.163.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
SMTP_USE_SSL = os.getenv("SMTP_USE_SSL", "true").strip().lower() in ("1", "true", "yes")
SMTP_USE_TLS = os.getenv("SMTP_USE_TLS", "false").strip().lower() in ("1", "true", "yes")
SMTP_USERNAME = os.getenv("SMTP_USERNAME", "").strip()
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM = os.getenv("SMTP_FROM", "").strip() or SMTP_USERNAME
SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "1D100").strip()

# 逗号分隔的管理员用户名。启动后对应账号首次登录时会自动获得管理员角色。
ADMIN_USERNAMES = {
    name.strip().lower()
    for name in os.getenv("ADMIN_USERNAMES", "").split(",")
    if name.strip()
}

EMAIL_CODE_TTL_SECONDS = int(os.getenv("EMAIL_CODE_TTL_SECONDS", "600"))
EMAIL_CODE_RESEND_SECONDS = int(os.getenv("EMAIL_CODE_RESEND_SECONDS", "60"))
EMAIL_CODE_MAX_ATTEMPTS = int(os.getenv("EMAIL_CODE_MAX_ATTEMPTS", "5"))
EMAIL_CODE_HOURLY_LIMIT = int(os.getenv("EMAIL_CODE_HOURLY_LIMIT", "5"))
EMAIL_CODE_DAILY_LIMIT = int(os.getenv("EMAIL_CODE_DAILY_LIMIT", "10"))
EMAIL_GLOBAL_DAILY_LIMIT = int(os.getenv("EMAIL_GLOBAL_DAILY_LIMIT", "200"))

if EMAIL_BACKEND not in {"console", "smtp"}:
    raise RuntimeError("EMAIL_BACKEND 只能是 console 或 smtp")

if EMAIL_BACKEND == "smtp":
    required = {
        "SMTP_USERNAME": SMTP_USERNAME,
        "SMTP_PASSWORD": SMTP_PASSWORD,
        "SMTP_FROM": SMTP_FROM,
    }
    missing = [name for name, value in required.items() if not value]
    if missing:
        raise RuntimeError(
            "EMAIL_BACKEND=smtp 时缺少配置：" + ", ".join(missing)
        )
