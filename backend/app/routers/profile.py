from fastapi import APIRouter, Depends

from app.db import get_db
from app.deps import get_current_user
from app.schemas import ProfileOverview

router = APIRouter(prefix="/api/profile", tags=["profile"])


@router.get("/overview", response_model=ProfileOverview)
def profile_overview(
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    user_id = current_user["id"]

    with db.cursor() as cur:
        cur.execute(
            """
            SELECT
                COALESCE(SUM(s.owner_id = %s), 0) AS hosted,
                COALESCE(
                    SUM(s.owner_id <> %s AND p.user_id IS NOT NULL),
                    0
                ) AS joined,
                COALESCE(SUM(s.status = 'finished'), 0) AS finished,
                COALESCE(
                    SUM(
                        CASE
                            WHEN s.status = 'finished'
                             AND s.started_at IS NOT NULL
                             AND s.ended_at IS NOT NULL
                            THEN TIMESTAMPDIFF(
                                MINUTE,
                                s.started_at,
                                s.ended_at
                            )
                            ELSE 0
                        END
                    ),
                    0
                ) AS total_minutes
            FROM game_sessions s
            LEFT JOIN game_session_participants p
                ON p.session_id = s.id AND p.user_id = %s
            WHERE s.owner_id = %s OR p.user_id IS NOT NULL
            """,
            (user_id, user_id, user_id, user_id),
        )
        stats = cur.fetchone()

    return {
        "stats": {
            "hosted": int(stats["hosted"] or 0),
            "joined": int(stats["joined"] or 0),
            "finished": int(stats["finished"] or 0),
            "total_minutes": int(stats["total_minutes"] or 0),
        }
    }
