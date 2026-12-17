from tests.test_profile import (
    auth_header,
    login_user,
    register_user,
)


def promote_admin(monkeypatch, username: str = "admin") -> None:
    monkeypatch.setattr(
        "app.routers.auth.ADMIN_USERNAMES",
        {username.lower()},
    )


def setup_admin(client, outbox, monkeypatch) -> tuple[dict, str]:
    promote_admin(monkeypatch)
    admin = register_user(client, outbox, "admin", "admin@example.com")
    token = login_user(client, "admin")
    return admin, token


def test_admin_users_require_admin(client, outbox):
    register_user(client, outbox, "alice", "alice@example.com")
    token = login_user(client, "alice")

    r = client.get("/api/admin/users", headers=auth_header(token))
    assert r.status_code == 403
    assert r.json()["detail"] == "需要管理员权限"


def test_configured_admin_is_promoted_on_login(client, outbox, monkeypatch):
    admin, token = setup_admin(client, outbox, monkeypatch)

    r = client.get("/api/auth/me", headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["role"] == "admin"
    assert r.json()["last_login_at"] is not None

    r = client.get("/api/admin/users", headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["total"] == 1
    assert admin["role"] == "user"


def test_admin_user_list(client, outbox, monkeypatch):
    _, token = setup_admin(client, outbox, monkeypatch)
    register_user(client, outbox, "alice", "alice@example.com")
    register_user(client, outbox, "bob", "bob@example.com")

    r = client.get(
        "/api/admin/users?query=alice",
        headers=auth_header(token),
    )
    assert r.status_code == 200, r.text
    users = r.json()
    assert users["total"] == 1

    alice = users["items"][0]
    assert alice["username"] == "alice"
    assert alice["email"] == "alice@example.com"
    assert alice["role"] == "user"
    assert alice["created_at"] is not None
    assert set(alice) == {"id", "username", "email", "role", "created_at"}

    r = client.get(
        "/api/admin/users?query=example.com",
        headers=auth_header(token),
    )
    assert r.json()["total"] == 3

    r = client.get(
        "/api/admin/users?page=1&page_size=2",
        headers=auth_header(token),
    )
    body = r.json()
    assert body["total"] == 3
    assert len(body["items"]) == 2
    assert body["page"] == 1
    assert body["page_size"] == 2
