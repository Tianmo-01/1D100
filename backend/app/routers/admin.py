from fastapi import APIRouter, Depends, Query

from app.db import get_db
from app.deps import require_admin
from app.schemas import AdminUserPage

router = APIRouter(
    prefix="/api/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin)],
)


@router.get("/users", response_model=AdminUserPage)
def admin_users(
    query: str = Query(""),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    db=Depends(get_db),
):
    query = query.strip()
    where_sql = "1 = 1"
    params: list = []

    if query:
        pattern = f"%{query}%"
        where_sql = "(u.username LIKE %s OR u.email LIKE %s)"
        params = [pattern, pattern]

    with db.cursor() as cur:
        cur.execute(
            f"SELECT COUNT(*) AS total FROM users u WHERE {where_sql}",
            params,
        )
        total = cur.fetchone()["total"]

        cur.execute(
            f"""
            SELECT
                u.id,
                u.username,
                u.email,
                u.`role`,
                u.created_at
            FROM users u
            WHERE {where_sql}
            ORDER BY u.created_at DESC, u.id DESC
            LIMIT %s OFFSET %s
            """,
            (*params, page_size, (page - 1) * page_size),
        )
        items = cur.fetchall()

    return {
        "items": items,
        "total": int(total),
        "page": page,
        "page_size": page_size,
    }
