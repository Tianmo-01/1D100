from datetime import datetime, timedelta, timezone

import jwt
import pytest

from app.config import ALGORITHM, SECRET_KEY

PASSWORD = "password123"


def send_code(client, outbox, email: str = "alice@example.com"):
    r = client.post(
        "/api/auth/email-code",
        json={"email": email},
    )
    assert r.status_code == 200, r.text
    return outbox[-1]["code"]


def register(
    client,
    outbox,
    username: str = "alice",
    email: str = "alice@example.com",
):
    code = send_code(client, outbox, email)
    return client.post(
        "/api/auth/register",
        json={
            "username": username,
            "email": email,
            "code": code,
            "password": PASSWORD,
        },
    )


def send_reset_code(
    client,
    outbox,
    email: str = "alice@example.com",
):
    r = client.post(
        "/api/auth/password-reset-code",
        json={"email": email},
    )
    assert r.status_code == 200, r.text
    return outbox[-1]["code"]


def reset_password(
    client,
    code: str,
    email: str = "alice@example.com",
    new_password: str = "newpassword123",
):
    return client.post(
        "/api/auth/password-reset",
        json={
            "email": email,
            "code": code,
            "new_password": new_password,
        },
    )


def login(client, username: str = "alice", password: str = PASSWORD):
    return client.post(
        "/api/auth/login",
        json={"username": username, "password": password},
    )


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# 检测健康
def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"ok": True}


# 检测注册成功
def test_register_success(client, outbox):
    r = register(client, outbox)
    assert r.status_code == 201

    body = r.json()
    assert body["id"] > 0
    assert body["username"] == "alice"
    assert body["email"] == "alice@example.com"
    assert body["email_verified_at"] is not None
    assert "password_hash" not in body
    assert "created_at" in body


# 检测重名情况
def test_register_duplicate_username(client, outbox):
    assert register(client, outbox, email="alice@example.com").status_code == 201

    r = register(client, outbox, email="bob@example.com")
    assert r.status_code == 409
    assert r.json()["detail"] == "用户名已被占用"


# 检测邮箱已注册
def test_register_duplicate_email(client, outbox):
    assert register(client, outbox, email="alice@example.com").status_code == 201

    r = client.post(
        "/api/auth/email-code",
        json={"email": "alice@example.com"},
    )
    assert r.status_code == 409
    assert r.json()["detail"] == "该邮箱已被注册"


@pytest.mark.parametrize(
    "payload",
    [
        {
            "username": "",
            "email": "alice@example.com",
            "code": "123456",
            "password": PASSWORD,
        },  # 用户名为空
        {
            "username": "bad name",
            "email": "alice@example.com",
            "code": "123456",
            "password": PASSWORD,
        },  # 含空格
        {
            "username": "alice",
            "email": "not-an-email",
            "code": "123456",
            "password": PASSWORD,
        },  # 邮箱格式错误
        {
            "username": "alice",
            "email": "alice@example.com",
            "code": "12345",
            "password": PASSWORD,
        },  # 验证码不是 6 位
        {
            "username": "alice",
            "email": "alice@example.com",
            "code": "123456",
            "password": "1234567",
        },  # 密码不足 8 位
    ],
)
# 检测注册失败
def test_register_validation(client, payload):
    r = client.post("/api/auth/register", json=payload)
    assert r.status_code == 422


# 检测发码成功
def test_send_email_code_success(client, outbox):
    r = client.post(
        "/api/auth/email-code",
        json={"email": "Alice@Example.com"},
    )
    assert r.status_code == 200
    assert r.json() == {"expires_in": 600, "resend_after": 60}
    assert outbox[-1]["email"] == "alice@example.com"
    assert len(outbox[-1]["code"]) == 6
    assert outbox[-1]["code"].isdigit()
    assert "code" not in r.json()


# 检测重发冷却
def test_send_email_code_cooldown(client, outbox):
    assert client.post(
        "/api/auth/email-code",
        json={"email": "alice@example.com"},
    ).status_code == 200

    r = client.post(
        "/api/auth/email-code",
        json={"email": "alice@example.com"},
    )
    assert r.status_code == 429
    assert "Retry-After" in r.headers


# 检测全局每日上限
def test_send_email_code_global_limit(client, outbox, monkeypatch):
    monkeypatch.setattr(
        "app.routers.auth.EMAIL_GLOBAL_DAILY_LIMIT",
        1,
    )

    assert client.post(
        "/api/auth/email-code",
        json={"email": "alice@example.com"},
    ).status_code == 200

    r = client.post(
        "/api/auth/email-code",
        json={"email": "bob@example.com"},
    )
    assert r.status_code == 429
    assert r.json()["detail"] == "今日邮件发送量已达上限"


# 检测发码邮箱格式
def test_send_email_code_invalid_email(client):
    r = client.post(
        "/api/auth/email-code",
        json={"email": "not-an-email"},
    )
    assert r.status_code == 422


# 检测验证码错误
def test_register_wrong_code(client, outbox):
    code = send_code(client, outbox)
    wrong = "000000" if code != "000000" else "111111"

    r = client.post(
        "/api/auth/register",
        json={
            "username": "alice",
            "email": "alice@example.com",
            "code": wrong,
            "password": PASSWORD,
        },
    )
    assert r.status_code == 400
    assert r.json()["detail"] == "验证码错误"


# 检测验证码只能使用一次
def test_register_code_single_use(client, outbox):
    code = send_code(client, outbox)

    first = client.post(
        "/api/auth/register",
        json={
            "username": "alice",
            "email": "alice@example.com",
            "code": code,
            "password": PASSWORD,
        },
    )
    assert first.status_code == 201

    second = client.post(
        "/api/auth/register",
        json={
            "username": "bob",
            "email": "alice@example.com",
            "code": code,
            "password": PASSWORD,
        },
    )
    assert second.status_code == 400
    assert second.json()["detail"] == "验证码无效或已过期，请重新获取"


# 检测验证码过期
def test_register_code_expired(client, outbox):
    code = send_code(client, outbox)

    from app.db import pool

    conn = pool.connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE email_verification_codes
                SET expires_at = NOW() - INTERVAL 1 SECOND
                WHERE email = %s
                """,
                ("alice@example.com",),
            )
        conn.commit()
    finally:
        conn.close()

    r = client.post(
        "/api/auth/register",
        json={
            "username": "alice",
            "email": "alice@example.com",
            "code": code,
            "password": PASSWORD,
        },
    )
    assert r.status_code == 400
    assert r.json()["detail"] == "验证码已过期，请重新获取"


# 检测错误次数过多
def test_register_too_many_attempts(client, outbox):
    code = send_code(client, outbox)
    wrong = "000000" if code != "000000" else "111111"

    for _ in range(5):
        r = client.post(
            "/api/auth/register",
            json={
                "username": "alice",
                "email": "alice@example.com",
                "code": wrong,
                "password": PASSWORD,
            },
        )
        assert r.status_code == 400

    r = client.post(
        "/api/auth/register",
        json={
            "username": "alice",
            "email": "alice@example.com",
            "code": code,
            "password": PASSWORD,
        },
    )
    assert r.status_code == 429
    assert r.json()["detail"] == "验证码尝试次数过多，请重新获取"


# 检测
def test_login_success(client, outbox):
    register(client, outbox)

    r = login(client)
    assert r.status_code == 200

    body = r.json()
    assert body["token_type"] == "bearer"
    assert body["expires_in"] > 0
    assert body["access_token"]
    assert body["user"]["username"] == "alice"
    assert body["user"]["email"] == "alice@example.com"


# 检测
def test_login_wrong_password(client, outbox):
    register(client, outbox)

    r = login(client, password="wrong-password")
    assert r.status_code == 401
    assert r.json()["detail"] == "用户名或密码错误"


def test_login_unknown_user(client):
    r = login(client, username="nobody")
    assert r.status_code == 401
    assert r.json()["detail"] == "用户名或密码错误"


# 登录状态的检测
def test_me_with_valid_token(client, outbox):
    register(client, outbox)
    token = login(client).json()["access_token"]

    r = client.get("/api/auth/me", headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["username"] == "alice"
    assert r.json()["email"] == "alice@example.com"


def test_me_without_token(client):
    r = client.get("/api/auth/me")
    assert r.status_code == 401
    assert r.json()["detail"] == "未登录"
    assert r.headers["WWW-Authenticate"] == "Bearer"


def test_me_with_tampered_token(client, outbox):
    register(client, outbox)
    token = login(client).json()["access_token"]

    header, payload, signature = token.split(".")
    first = "A" if signature[0] != "A" else "B"
    bad_token = f"{header}.{payload}.{first}{signature[1:]}"

    r = client.get("/api/auth/me", headers=auth_header(bad_token))
    assert r.status_code == 401


def test_me_with_expired_token(client, outbox):
    user_id = register(client, outbox).json()["id"]

    expired = jwt.encode(
        {
            "sub": str(user_id),
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        SECRET_KEY,
        algorithm=ALGORITHM,
    )

    r = client.get("/api/auth/me", headers=auth_header(expired))
    assert r.status_code == 401


def test_me_with_deleted_user(client, outbox):
    user_id = register(client, outbox).json()["id"]
    token = login(client).json()["access_token"]

    # 模拟用户被删除，但 token 还在有效期内
    from app.db import pool

    conn = pool.connection()
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM users WHERE id = %s", (user_id,))
        conn.commit()
    finally:
        conn.close()

    r = client.get("/api/auth/me", headers=auth_header(token))
    assert r.status_code == 401


# 检测老用户没有邮箱也能登录
def test_old_user_without_email_can_login(client, outbox):
    assert register(client, outbox).status_code == 201

    from app.db import pool

    conn = pool.connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE users
                SET email = NULL, email_verified_at = NULL
                WHERE username = %s
                """,
                ("alice",),
            )
        conn.commit()
    finally:
        conn.close()

    r = login(client)
    assert r.status_code == 200
    assert r.json()["user"]["email"] is None

    token = r.json()["access_token"]
    me = client.get("/api/auth/me", headers=auth_header(token))
    assert me.status_code == 200
    assert me.json()["email"] is None


# 最终检测
def test_login_username_case_insensitive(client, outbox):
    """MySQL 的 utf8mb4_0900_ai_ci 排序规则不区分大小写。"""
    register(client, outbox, "Alice")

    r = login(client, "alice")
    assert r.status_code == 200


def test_uses_test_database():
    """防止测试误连开发库。"""
    from app.config import MYSQL_DATABASE

    assert MYSQL_DATABASE == "d100_test"


# ===== 密码找回 =====


# 检测重置验证码发送成功
def test_send_password_reset_code_success(client, outbox):
    register(client, outbox)

    r = client.post(
        "/api/auth/password-reset-code",
        json={"email": "Alice@Example.com"},
    )
    assert r.status_code == 200
    assert r.json() == {"expires_in": 600, "resend_after": 60}
    assert outbox[-1]["email"] == "alice@example.com"
    assert outbox[-1]["purpose"] == "password_reset"
    assert len(outbox[-1]["code"]) == 6


# 检测未注册邮箱不能接收重置验证码
def test_send_password_reset_code_unknown_email(client):
    r = client.post(
        "/api/auth/password-reset-code",
        json={"email": "nobody@example.com"},
    )
    assert r.status_code == 404
    assert r.json()["detail"] == "该邮箱未注册"


# 检测重置验证码重发冷却
def test_send_password_reset_code_cooldown(client, outbox):
    register(client, outbox)
    send_reset_code(client, outbox)

    r = client.post(
        "/api/auth/password-reset-code",
        json={"email": "alice@example.com"},
    )
    assert r.status_code == 429
    assert "Retry-After" in r.headers


# 检测密码重置成功，旧密码失效
def test_reset_password_success(client, outbox):
    register(client, outbox)
    code = send_reset_code(client, outbox)

    r = reset_password(client, code)
    assert r.status_code == 204

    assert login(client).status_code == 401
    assert login(client, password="newpassword123").status_code == 200


# 检测重置验证码错误
def test_reset_password_wrong_code(client, outbox):
    register(client, outbox)
    code = send_reset_code(client, outbox)
    wrong = "000000" if code != "000000" else "111111"

    r = reset_password(client, wrong)
    assert r.status_code == 400
    assert r.json()["detail"] == "验证码错误"


# 检测重置验证码过期
def test_reset_password_code_expired(client, outbox):
    register(client, outbox)
    code = send_reset_code(client, outbox)

    from app.db import pool

    conn = pool.connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE email_verification_codes
                SET expires_at = NOW() - INTERVAL 1 SECOND
                WHERE email = %s AND purpose = 'password_reset'
                """,
                ("alice@example.com",),
            )
        conn.commit()
    finally:
        conn.close()

    r = reset_password(client, code)
    assert r.status_code == 400
    assert r.json()["detail"] == "验证码已过期，请重新获取"


# 检测重置验证码只能使用一次
def test_reset_password_code_single_use(client, outbox):
    register(client, outbox)
    code = send_reset_code(client, outbox)

    assert reset_password(client, code).status_code == 204

    r = reset_password(client, code, new_password="anotherpass123")
    assert r.status_code == 400
    assert r.json()["detail"] == "验证码无效或已过期，请重新获取"


# 检测重置密码参数校验
@pytest.mark.parametrize(
    "payload",
    [
        {
            "email": "alice@example.com",
            "code": "12345",
            "new_password": "newpassword123",
        },  # 验证码不是 6 位
        {
            "email": "alice@example.com",
            "code": "123456",
            "new_password": "1234567",
        },  # 新密码不足 8 位
        {
            "email": "not-an-email",
            "code": "123456",
            "new_password": "newpassword123",
        },  # 邮箱格式错误
    ],
)
def test_reset_password_validation(client, payload):
    r = client.post("/api/auth/password-reset", json=payload)
    assert r.status_code == 422
