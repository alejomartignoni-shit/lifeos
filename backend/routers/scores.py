from fastapi import APIRouter, Query
from datetime import date, timedelta
from backend.database import get_db
from backend.scoring import calculate_composite_score

router = APIRouter(prefix="/api/scores", tags=["scores"])


def _get_scores_for_date(conn, d: str) -> dict | None:
    row = conn.execute("SELECT id FROM checkins WHERE date=?", (d,)).fetchone()
    if not row:
        return None
    checkin_id = row["id"]
    scores = {
        r["domain"]: r["score"]
        for r in conn.execute(
            "SELECT domain, score FROM domain_scores WHERE checkin_id=?", (checkin_id,)
        ).fetchall()
    }
    if not scores:
        return None
    composite = calculate_composite_score(scores)
    return {"domain_scores": scores, "composite": composite}


@router.get("/weekly")
def get_weekly_scores():
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    conn = get_db()
    try:
        domain_totals = {"salud": [], "foco": [], "dinero": [], "contenido": []}
        composites = []
        for i in range(7):
            d = (week_start + timedelta(days=i)).isoformat()
            result = _get_scores_for_date(conn, d)
            if result:
                for domain, score in result["domain_scores"].items():
                    domain_totals[domain].append(score)
                composites.append(result["composite"])

        def avg(lst):
            return round(sum(lst) / len(lst), 1) if lst else 0.0

        return {
            "week_score_0_100": avg(composites),
            "domain_breakdown": {d: avg(v) for d, v in domain_totals.items()},
            "days_with_data": len(composites),
            "week_start": week_start.isoformat(),
        }
    finally:
        conn.close()


@router.get("/monthly")
def get_monthly_scores(month: str = Query(default=None)):
    if not month:
        month = date.today().strftime("%Y-%m")
    year, m = int(month.split("-")[0]), int(month.split("-")[1])
    from calendar import monthrange
    days_in_month = monthrange(year, m)[1]
    month_start = date(year, m, 1)

    conn = get_db()
    try:
        week_scores = {}
        domain_all = {"salud": [], "foco": [], "dinero": [], "contenido": []}
        composites = []

        for day_i in range(days_in_month):
            d = (month_start + timedelta(days=day_i))
            week_num = d.isocalendar()[1]
            result = _get_scores_for_date(conn, d.isoformat())
            if result:
                composites.append(result["composite"])
                for domain, score in result["domain_scores"].items():
                    domain_all[domain].append(score)
                week_scores.setdefault(week_num, []).append(result["composite"])

        def avg(lst):
            return round(sum(lst) / len(lst), 1) if lst else 0.0

        return {
            "month": month,
            "month_score": avg(composites),
            "week_by_week": [{"week": w, "score": avg(s)} for w, s in sorted(week_scores.items())],
            "domain_averages": {d: avg(v) for d, v in domain_all.items()},
            "days_with_data": len(composites),
        }
    finally:
        conn.close()


@router.get("/annual")
def get_annual_scores(year: int = Query(default=None)):
    if not year:
        year = date.today().year
    jan1 = date(year, 1, 1)
    dec31 = date(year, 12, 31)

    conn = get_db()
    try:
        rows = conn.execute(
            """
            SELECT c.date, AVG(ds.score) as composite
            FROM checkins c
            JOIN domain_scores ds ON ds.checkin_id = c.id
            WHERE c.date >= ? AND c.date <= ?
            GROUP BY c.date
            """,
            (jan1.isoformat(), dec31.isoformat())
        ).fetchall()
        score_map = {r["date"]: round(r["composite"], 1) for r in rows}

        result = []
        current = jan1
        while current <= dec31:
            ds = current.isoformat()
            result.append({"date": ds, "score": score_map.get(ds)})
            current += timedelta(days=1)
        return result
    finally:
        conn.close()
