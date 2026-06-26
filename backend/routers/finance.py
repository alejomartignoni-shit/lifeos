from fastapi import APIRouter, HTTPException, Query
from backend.database import get_db
from backend.models import FinanceEntry, FinanceGoalCreate, FinanceGoalUpdate

router = APIRouter(prefix="/api/finance", tags=["finance"])


@router.post("", status_code=201)
def create_entry(body: FinanceEntry):
    conn = get_db()
    try:
        cur = conn.execute(
            "INSERT INTO finance_entries (month, type, amount, category, description) VALUES (?, ?, ?, ?, ?)",
            (body.month, body.type, body.amount, body.category, body.description)
        )
        conn.commit()
        return {"id": cur.lastrowid, **body.model_dump()}
    finally:
        conn.close()


@router.get("/summary")
def get_summary(month: str = Query(default=None)):
    from datetime import date
    if not month:
        month = date.today().strftime("%Y-%m")
    conn = get_db()
    try:
        rows = conn.execute(
            "SELECT type, SUM(amount) as total FROM finance_entries WHERE month=? GROUP BY type",
            (month,)
        ).fetchall()
        totals = {r["type"]: r["total"] for r in rows}
        ingresos = totals.get("ingreso", 0)
        gastos = totals.get("gasto", 0)
        bot_pnl = totals.get("bot_pnl", 0)
        cat_rows = conn.execute(
            "SELECT category, SUM(amount) as total FROM finance_entries WHERE month=? AND type='gasto' GROUP BY category ORDER BY total DESC",
            (month,)
        ).fetchall()
        category_breakdown = [{"category": r["category"] or "Otros", "amount": round(r["total"], 2)} for r in cat_rows]

        return {
            "month": month,
            "ingresos_total": ingresos,
            "gastos_total": gastos,
            "bot_pnl_total": bot_pnl,
            "saldo_neto": ingresos - gastos + bot_pnl,
            "category_breakdown": category_breakdown,
        }
    finally:
        conn.close()


@router.get("/entries")
def get_entries(month: str = Query(default=None)):
    from datetime import date
    if not month:
        month = date.today().strftime("%Y-%m")
    conn = get_db()
    try:
        rows = conn.execute(
            "SELECT * FROM finance_entries WHERE month=? ORDER BY created_at DESC", (month,)
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@router.post("/goals", status_code=201)
def create_goal(body: FinanceGoalCreate):
    conn = get_db()
    try:
        cur = conn.execute(
            "INSERT INTO finance_goals (name, target_amount, current_amount, deadline) VALUES (?, ?, ?, ?)",
            (body.name, body.target_amount, body.current_amount, body.deadline)
        )
        conn.commit()
        return {"id": cur.lastrowid, **body.model_dump()}
    finally:
        conn.close()


@router.get("/goals")
def get_goals():
    conn = get_db()
    try:
        rows = conn.execute("SELECT * FROM finance_goals ORDER BY deadline ASC").fetchall()
        result = []
        for r in rows:
            g = dict(r)
            g["progress_pct"] = round(g["current_amount"] / g["target_amount"] * 100, 1) if g["target_amount"] > 0 else 0
            g["on_track"] = g["progress_pct"] >= 50
            result.append(g)
        return result
    finally:
        conn.close()


@router.patch("/goals/{goal_id}")
def update_goal(goal_id: int, body: FinanceGoalUpdate):
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM finance_goals WHERE id=?", (goal_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Meta no encontrada")
        updates = body.model_dump(exclude_none=True)
        if not updates:
            return dict(row)
        sets = ", ".join(f"{k}=?" for k in updates)
        sets += ", updated_at=datetime('now')"
        conn.execute(f"UPDATE finance_goals SET {sets} WHERE id=?", (*updates.values(), goal_id))
        conn.commit()
        updated = dict(conn.execute("SELECT * FROM finance_goals WHERE id=?", (goal_id,)).fetchone())
        updated["progress_pct"] = round(updated["current_amount"] / updated["target_amount"] * 100, 1)
        return updated
    finally:
        conn.close()
