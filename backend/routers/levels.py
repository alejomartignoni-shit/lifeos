from fastapi import APIRouter
from backend.database import get_db

router = APIRouter(prefix="/api/levels", tags=["levels"])


@router.get("")
def get_levels():
    conn = get_db()
    try:
        rows = conn.execute("SELECT * FROM domain_levels").fetchall()
        return {r["domain"]: {
            "level": r["level"],
            "xp": r["xp"],
            "xp_to_next": r["xp_to_next"],
            "progress_pct": round(r["xp"] / r["xp_to_next"] * 100, 1) if r["xp_to_next"] > 0 else 0
        } for r in rows}
    finally:
        conn.close()


@router.get("/history")
def get_level_history():
    conn = get_db()
    try:
        rows = conn.execute(
            "SELECT domain, new_level, date, created_at FROM level_history ORDER BY created_at DESC LIMIT 50"
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()
