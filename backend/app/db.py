import pymysql
from dbutils.pooled_db import PooledDB
from pymysql.cursors import DictCursor

from app.config import (
    MYSQL_DATABASE,
    MYSQL_HOST,
    MYSQL_PASSWORD,
    MYSQL_PORT,
    MYSQL_USER,
)

# 连接池：进程内复用连接，conn.close() 是“归还”而不是真正断开
pool = PooledDB(
    creator=pymysql,
    maxconnections=10,
    mincached=1,
    maxcached=5,
    blocking=True,
    ping=1,                     # 借出时检查连接是否存活
    host=MYSQL_HOST,
    port=MYSQL_PORT,
    user=MYSQL_USER,
    password=MYSQL_PASSWORD,
    database=MYSQL_DATABASE,
    charset="utf8mb4",
    cursorclass=DictCursor,     # 查询结果直接是 dict
    autocommit=False,
)


def get_db():
    """每个请求借一个连接，结束后归还。"""
    conn = pool.connection()
    try:
        yield conn
    finally:
        conn.rollback()         # 兜底：未提交的写入被回滚
        conn.close()


def _column_exists(cur, table: str, column: str) -> bool:
    cur.execute(
        """
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = %s
          AND TABLE_NAME = %s
          AND COLUMN_NAME = %s
        """,
        (MYSQL_DATABASE, table, column),
    )
    return cur.fetchone() is not None


def _index_exists(cur, table: str, index: str) -> bool:
    cur.execute(
        """
        SELECT 1
        FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = %s
          AND TABLE_NAME = %s
          AND INDEX_NAME = %s
        """,
        (MYSQL_DATABASE, table, index),
    )
    return cur.fetchone() is not None


def init_db() -> None:
    """启动时建表，可重复执行。"""
    conn = pool.connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                    username          VARCHAR(32) NOT NULL,
                    email             VARCHAR(254) NULL,
                    email_verified_at DATETIME NULL,
                    password_hash     VARCHAR(255) NOT NULL,
                    `role`            ENUM('user', 'admin') NOT NULL DEFAULT 'user',
                    last_login_at     DATETIME NULL,
                    created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (id),
                    UNIQUE KEY uk_users_username (username),
                    UNIQUE KEY uk_users_email (email)
                ) ENGINE=InnoDB
                  DEFAULT CHARSET=utf8mb4
                  COLLATE=utf8mb4_0900_ai_ci
                """
            )

            # 兼容已经存在的旧 users 表
            if not _column_exists(cur, "users", "email"):
                cur.execute(
                    "ALTER TABLE users ADD COLUMN email VARCHAR(254) NULL AFTER username"
                )
            if not _column_exists(cur, "users", "email_verified_at"):
                cur.execute(
                    "ALTER TABLE users ADD COLUMN email_verified_at DATETIME NULL AFTER email"
                )
            if not _column_exists(cur, "users", "role"):
                cur.execute(
                    "ALTER TABLE users ADD COLUMN `role` ENUM('user', 'admin') "
                    "NOT NULL DEFAULT 'user' AFTER password_hash"
                )
            if not _column_exists(cur, "users", "last_login_at"):
                cur.execute(
                    "ALTER TABLE users ADD COLUMN last_login_at DATETIME NULL "
                    "AFTER `role`"
                )
            if not _index_exists(cur, "users", "uk_users_email"):
                cur.execute(
                    "ALTER TABLE users ADD UNIQUE KEY uk_users_email (email)"
                )

            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS email_verification_codes (
                    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                    email       VARCHAR(254) NOT NULL,
                    purpose     VARCHAR(16) NOT NULL DEFAULT 'register',
                    code_hash   CHAR(64) NOT NULL,
                    attempts    TINYINT UNSIGNED NOT NULL DEFAULT 0,
                    expires_at  DATETIME NOT NULL,
                    consumed_at DATETIME NULL,
                    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (id),
                    KEY idx_email_purpose_created (email, purpose, created_at),
                    KEY idx_expires (expires_at)
                ) ENGINE=InnoDB
                  DEFAULT CHARSET=utf8mb4
                  COLLATE=utf8mb4_0900_ai_ci
                """
            )

            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS game_sessions (
                    id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                    title        VARCHAR(100) NOT NULL,
                    description  VARCHAR(1000) NULL,
                    status       ENUM(
                                     'planned',
                                     'ongoing',
                                     'finished',
                                     'cancelled'
                                 ) NOT NULL DEFAULT 'planned',
                    owner_id     BIGINT UNSIGNED NOT NULL,
                    scheduled_at DATETIME NULL,
                    started_at   DATETIME NULL,
                    ended_at     DATETIME NULL,
                    created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                                 ON UPDATE CURRENT_TIMESTAMP,
                    PRIMARY KEY (id),
                    KEY idx_game_sessions_owner (owner_id),
                    KEY idx_game_sessions_status (status),
                    KEY idx_game_sessions_created (created_at)
                ) ENGINE=InnoDB
                  DEFAULT CHARSET=utf8mb4
                  COLLATE=utf8mb4_0900_ai_ci
                """
            )

            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS game_session_participants (
                    session_id BIGINT UNSIGNED NOT NULL,
                    user_id    BIGINT UNSIGNED NOT NULL,
                    `role`     ENUM('kp', 'player') NOT NULL DEFAULT 'player',
                    joined_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (session_id, user_id),
                    KEY idx_game_session_participants_user (user_id)
                ) ENGINE=InnoDB
                  DEFAULT CHARSET=utf8mb4
                  COLLATE=utf8mb4_0900_ai_ci
                """
            )
        conn.commit()
    finally:
        conn.close()
