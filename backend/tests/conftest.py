import os

# 关键：必须在导入 app 之前设置，config 只在第一次导入时读取环境变量
os.environ["MYSQL_DATABASE"] = "d100_test"
# 测试永远不连接真实 SMTP，避免依赖 .env 里的邮件配置
os.environ["EMAIL_BACKEND"] = "console"
# 管理员提升由测试自行 monkeypatch，避免受本地 .env 影响
os.environ["ADMIN_USERNAMES"] = ""

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="session")
def client():
    # with 会触发 lifespan → init_db()，在测试库里建表
    with TestClient(app) as c:
        yield c


@pytest.fixture
def outbox(monkeypatch):
    """拦截真实邮件发送，把验证码留在内存里供测试读取。"""
    sent: list[dict[str, str]] = []

    def fake_send(
        to_email: str,
        code: str,
        purpose: str = "register",
    ) -> None:
        sent.append({"email": to_email, "code": code, "purpose": purpose})

    monkeypatch.setattr(
        "app.routers.auth.send_verification_email",
        fake_send,
    )
    return sent


@pytest.fixture(autouse=True)
def clean_tables(client):
    """每个测试开始前清空数据，保证测试互不影响。"""
    from app.db import pool

    conn = pool.connection()
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM game_session_participants")
            cur.execute("DELETE FROM game_sessions")
            cur.execute("DELETE FROM email_verification_codes")
            cur.execute("DELETE FROM users")
        conn.commit()
    finally:
        conn.close()
