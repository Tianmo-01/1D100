import smtplib
import ssl
from email.message import EmailMessage

from app.config import (
    EMAIL_BACKEND,
    EMAIL_CODE_TTL_SECONDS,
    SMTP_FROM,
    SMTP_FROM_NAME,
    SMTP_HOST,
    SMTP_PASSWORD,
    SMTP_PORT,
    SMTP_USE_SSL,
    SMTP_USE_TLS,
    SMTP_USERNAME,
)


EMAIL_SUBJECTS = {
    "register": "1D100 注册验证码",
    "password_reset": "1D100 密码重置验证码",
}

EMAIL_LABELS = {
    "register": "注册",
    "password_reset": "密码重置",
}


def send_verification_email(
    to_email: str,
    code: str,
    purpose: str = "register",
) -> None:
    """发送邮箱验证码。开发阶段用 console，不依赖真实 SMTP。"""
    if EMAIL_BACKEND == "console":
        print(f"[DEV] {purpose} code {code} -> {to_email}")
        return

    minutes = max(1, EMAIL_CODE_TTL_SECONDS // 60)
    label = EMAIL_LABELS.get(purpose, "验证")

    message = EmailMessage()
    message["From"] = f"{SMTP_FROM_NAME} <{SMTP_FROM}>"
    message["To"] = to_email
    message["Subject"] = EMAIL_SUBJECTS.get(purpose, "1D100 验证码")
    message.set_content(
        f"你的{label}验证码是 {code}，{minutes} 分钟内有效。\n"
        "如果不是你本人操作，请忽略这封邮件。"
    )

    context = ssl.create_default_context()

    if SMTP_USE_SSL:
        with smtplib.SMTP_SSL(
            SMTP_HOST,
            SMTP_PORT,
            timeout=10,
            context=context,
        ) as smtp:
            smtp.login(SMTP_USERNAME, SMTP_PASSWORD)
            smtp.send_message(message)
        return

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as smtp:
        if SMTP_USE_TLS:
            smtp.starttls(context=context)
        smtp.login(SMTP_USERNAME, SMTP_PASSWORD)
        smtp.send_message(message)
