from fastapi import APIRouter
from datetime import date

from backend.database import get_db

router = APIRouter(prefix="/api/streak", tags=["streak"])


@router.get("")
def get_streak():
    today = date.today().isoformat()
    conn = get_db()
    try:
        row = dict(conn.execute("SELECT * FROM streaks LIMIT 1").fetchone())
        today_checkin = conn.execute(
            "SELECT id FROM checkins WHERE date=?", (today,)
        ).fetchone()
        row["streak_active_today"] = today_checkin is not None
        return row
    finally:
        conn.close()
