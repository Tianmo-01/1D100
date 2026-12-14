from datetime import datetime, timedelta

from app.db import pool

PASSWORD = "password123"


def send_code(client, outbox, email: str):
    r = client.post("/api/auth/email-code", json={"email": email})
    assert r.status_code == 200, r.text
    return outbox[-1]["code"]


def register_user(
    client,
    outbox,
    username: str,
    email: str,
) -> dict:
    code = send_code(client, outbox, email)
    r = client.post(
        "/api/auth/register",
        json={
            "username": username,
            "email": email,
            "code": code,
            "password": PASSWORD,
        },
    )
    assert r.status_code == 201, r.text
    return r.json()


def login_user(client, username: str, password: str = PASSWORD) -> str:
    r = client.post(
        "/api/auth/login",
        json={"username": username, "password": password},
    )
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def create_session(
    owner_id: int,
    title: str,
    status: str = "finished",
    participant_ids: tuple[int, ...] = (),
    started_minutes_ago: int = 120,
    duration_minutes: int = 60,
) -> int:
    now = datetime.now()
    started_at = now - timedelta(minutes=started_minutes_ago)
    ended_at = started_at + timedelta(minutes=duration_minutes)
    scheduled_at = started_at

    conn = pool.connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO game_sessions
                    (
                        title,
                        description,
                        status,
                        owner_id,
                        scheduled_at,
                        started_at,
                        ended_at
                    )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    title,
                    f"{title} 的简介",
                    status,
                    owner_id,
                    scheduled_at,
                    started_at if status in {"ongoing", "finished"} else None,
                    ended_at if status == "finished" else None,
                ),
            )
            session_id = cur.lastrowid

            for user_id in participant_ids:
                cur.execute(
                    """
                    INSERT INTO game_session_participants
                        (session_id, user_id, `role`)
                    VALUES (%s, %s, 'player')
                    """,
                    (session_id, user_id),
                )
        conn.commit()
    finally:
        conn.close()

    return session_id


def test_profile_requires_login(client):
    r = client.get("/api/profile/overview")
    assert r.status_code == 401


def test_profile_overview_stats(client, outbox):
    alice = register_user(client, outbox, "alice", "alice@example.com")
    bob = register_user(client, outbox, "bob", "bob@example.com")
    token = login_user(client, "alice")

    create_session(
        alice["id"],
        "我主持的一团",
        participant_ids=(bob["id"],),
        duration_minutes=90,
    )
    create_session(
        bob["id"],
        "我参与的一团",
        participant_ids=(alice["id"],),
        duration_minutes=30,
    )
    create_session(alice["id"], "还在跑", status="ongoing")

    r = client.get("/api/profile/overview", headers=auth_header(token))
    assert r.status_code == 200, r.text
    body = r.json()

    assert body["stats"]["hosted"] == 2
    assert body["stats"]["joined"] == 1
    assert body["stats"]["finished"] == 2
    assert body["stats"]["total_minutes"] == 120
    assert set(body) == {"stats"}
