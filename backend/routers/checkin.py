from fastapi import APIRouter, HTTPException
from datetime import datetime, date, timedelta
import json

from backend.database import get_db
from backend.models import CheckinCreate, CheckinUpdate
from backend.scoring import calculate_domain_score, calculate_composite_score

router = APIRouter(prefix="/api/checkin", tags=["checkin"])


def _compute_and_store_scores(conn, checkin_id: int, payload: dict) -> dict:
    domains = ["salud", "foco", "dinero", "contenido"]
    domain_scores = {}
    domain_xp = {}

    conn.execute("DELETE FROM domain_scores WHERE checkin_id = ?", (checkin_id,))
    conn.execute("DELETE FROM habit_entries WHERE checkin_id = ?", (checkin_id,))

    for domain in domains:
        answers = payload.get(domain, {})
        result = calculate_domain_score(domain, answers)
        domain_scores[domain] = result["score"]
        domain_xp[domain] = result["xp"]

        conn.execute(
            "INSERT INTO domain_scores (checkin_id, domain, score, xp_earned) VALUES (?, ?, ?, ?)",
            (checkin_id, domain, result["score"], result["xp"])
        )

        for key, val in answers.items():
            if val is None:
                continue
            if isinstance(val, bool):
                conn.execute(
                    "INSERT INTO habit_entries (checkin_id, domain, question_key, value_bool) VALUES (?, ?, ?, ?)",
                    (checkin_id, domain, key, 1 if val else 0)
                )
            else:
                conn.execute(
                    "INSERT INTO habit_entries (checkin_id, domain, question_key, value_num) VALUES (?, ?, ?, ?)",
                    (checkin_id, domain, key, float(val))
                )

    composite = calculate_composite_score(domain_scores)
    return {"domain_scores": domain_scores, "domain_xp": domain_xp, "composite_score": composite}


def _update_streak(conn, checkin_date: str) -> dict:
    row = conn.execute("SELECT * FROM streaks LIMIT 1").fetchone()
    streak = dict(row)
    today = checkin_date
    last = streak["last_checkin_date"]

    if last is None:
        new_streak = 1
    elif last == today:
        new_streak = streak["current_streak"]
    else:
        last_dt = date.fromisoformat(last)
        today_dt = date.fromisoformat(today)
        diff = (today_dt - last_dt).days
        if diff == 1:
            new_streak = streak["current_streak"] + 1
        else:
            new_streak = 1

    new_longest = max(streak["longest_streak"], new_streak)
    conn.execute(
        "UPDATE streaks SET current_streak=?, longest_streak=?, last_checkin_date=?, updated_at=datetime('now')",
        (new_streak, new_longest, today)
    )
    return {"current_streak": new_streak, "longest_streak": new_longest}


def _add_xp(conn, domain_xp: dict) -> dict:
    level_ups = []
    for domain, xp in domain_xp.items():
        row = dict(conn.execute(
            "SELECT * FROM domain_levels WHERE domain=?", (domain,)
        ).fetchone())
        new_xp = row["xp"] + xp
        new_level = row["level"]
        new_xp_to_next = row["xp_to_next"]

        while new_xp >= new_xp_to_next:
            new_xp -= new_xp_to_next
            new_level += 1
            new_xp_to_next = new_level * 100
            conn.execute(
                "INSERT INTO level_history (domain, new_level) VALUES (?, ?)",
                (domain, new_level)
            )
            level_ups.append({"domain": domain, "new_level": new_level})

        conn.execute(
            "UPDATE domain_levels SET level=?, xp=?, xp_to_next=?, updated_at=datetime('now') WHERE domain=?",
            (new_level, new_xp, new_xp_to_next, domain)
        )
    return {"level_ups": level_ups}


@router.post("", status_code=201)
def create_checkin(body: CheckinCreate):
    conn = get_db()
    try:
        existing = conn.execute(
            "SELECT id FROM checkins WHERE date=?", (body.date,)
        ).fetchone()
        if existing:
            raise HTTPException(422, "Ya existe un checkin para esta fecha. Usa PUT para actualizar.")

        cur = conn.execute(
            "INSERT INTO checkins (date) VALUES (?)", (body.date,)
        )
        checkin_id = cur.lastrowid

        payload = body.model_dump()
        scores = _compute_and_store_scores(conn, checkin_id, payload)
        streak = _update_streak(conn, body.date)
        level_info = _add_xp(conn, scores["domain_xp"])

        conn.commit()
        return {
            "checkin_id": checkin_id,
            "date": body.date,
            "domain_scores": scores["domain_scores"],
            "composite_score": scores["composite_score"],
            "xp_earned": scores["domain_xp"],
            "streak": streak,
            "level_ups": level_info["level_ups"],
        }
    finally:
        conn.close()


@router.put("/{checkin_id}", status_code=200)
def update_checkin(checkin_id: int, body: CheckinUpdate):
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM checkins WHERE id=?", (checkin_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Checkin no encontrado")

        checkin_date = row["date"]
        payload = {
            "salud": body.salud or {},
            "foco": body.foco or {},
            "dinero": body.dinero or {},
            "contenido": body.contenido or {},
        }
        scores = _compute_and_store_scores(conn, checkin_id, payload)
        conn.execute("UPDATE checkins SET updated_at=datetime('now') WHERE id=?", (checkin_id,))
        conn.commit()
        return {
            "checkin_id": checkin_id,
            "date": checkin_date,
            "domain_scores": scores["domain_scores"],
            "composite_score": scores["composite_score"],
        }
    finally:
        conn.close()


@router.get("/today")
def get_today():
    today = date.today().isoformat()
    conn = get_db()
    try:
        row = conn.execute("SELECT id, date FROM checkins WHERE date=?", (today,)).fetchone()
        if not row:
            return None
        checkin_id = row["id"]
        scores = {
            r["domain"]: r["score"]
            for r in conn.execute(
                "SELECT domain, score FROM domain_scores WHERE checkin_id=?", (checkin_id,)
            ).fetchall()
        }
        composite = calculate_composite_score(scores)
        return {"checkin_id": checkin_id, "date": today, "domain_scores": scores, "composite_score": composite}
    finally:
        conn.close()


@router.get("/history")
def get_history(days: int = 30):
    conn = get_db()
    try:
        since = (date.today() - timedelta(days=days)).isoformat()
        rows = conn.execute(
            "SELECT id, date FROM checkins WHERE date >= ? ORDER BY date DESC", (since,)
        ).fetchall()
        result = []
        for row in rows:
            cid = row["id"]
            scores = {
                r["domain"]: r["score"]
                for r in conn.execute(
                    "SELECT domain, score FROM domain_scores WHERE checkin_id=?", (cid,)
                ).fetchall()
            }
            composite = calculate_composite_score(scores)
            result.append({"checkin_id": cid, "date": row["date"], "domain_scores": scores, "composite_score": composite})
        return result
    finally:
        conn.close()
