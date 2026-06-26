"""Demo data seeder — seeds 6 months of finance + 90 days of check-ins."""
import random
from datetime import date, timedelta
from fastapi import APIRouter
from backend.database import get_db
from backend.scoring import calculate_domain_score

router = APIRouter(prefix="/api", tags=["demo"])

FINANCE_SEED = [
    # (month, type, amount, category, description)
    # Jan 2026 — $920 income, $570 expenses
    ("2026-01", "ingreso",  500,   "Fidel",    "Setter enero"),
    ("2026-01", "ingreso",  420,   "AQ",        "Comisión cierre x2"),
    ("2026-01", "gasto",    180,   "Renta",     "Habitación"),
    ("2026-01", "gasto",    220,   "Comida",    "Super + delivery"),
    ("2026-01", "gasto",     80,   "Tools",     "Notion, Loom"),
    ("2026-01", "gasto",     90,   "Otros",     "Varios"),
    ("2026-01", "bot_pnl",    8.4, "Phoenix",   "Live bot Jan"),
    # Feb 2026 — $1100 income, $700 expenses
    ("2026-02", "ingreso",  600,   "Fidel",    "Setter febrero"),
    ("2026-02", "ingreso",  500,   "AQ",        "2 cierres"),
    ("2026-02", "gasto",    180,   "Renta",     "Habitación"),
    ("2026-02", "gasto",    195,   "Comida",    "Super"),
    ("2026-02", "gasto",     60,   "Tools",     "Software"),
    ("2026-02", "gasto",    120,   "Fitness",   "Gym + suplementos"),
    ("2026-02", "gasto",    145,   "Otros",     ""),
    ("2026-02", "bot_pnl",   -3.2, "Phoenix",  "Live bot Feb"),
    # Mar 2026 — $850 income, $640 expenses
    ("2026-03", "ingreso",  450,   "Fidel",    "Setter marzo"),
    ("2026-03", "ingreso",  400,   "AQ",        "1 cierre"),
    ("2026-03", "gasto",    180,   "Renta",     "Habitación"),
    ("2026-03", "gasto",    210,   "Comida",    "Super + salidas"),
    ("2026-03", "gasto",     90,   "Tools",     "Claude Pro, ClickUp"),
    ("2026-03", "gasto",    100,   "Fitness",   "Gym"),
    ("2026-03", "gasto",     60,   "Otros",     ""),
    ("2026-03", "bot_pnl",  15.1,  "Phoenix",  "Live bot Mar"),
    # Apr 2026 — $1350 income, $760 expenses
    ("2026-04", "ingreso",  700,   "Fidel",    "Setter abril — buen mes"),
    ("2026-04", "ingreso",  650,   "AQ",        "3 cierres"),
    ("2026-04", "gasto",    180,   "Renta",     "Habitación"),
    ("2026-04", "gasto",    230,   "Comida",    ""),
    ("2026-04", "gasto",     80,   "Tools",     ""),
    ("2026-04", "gasto",    120,   "Fitness",   "Gym + equipo"),
    ("2026-04", "gasto",    150,   "Otros",     "Ropa, cosas varias"),
    ("2026-04", "bot_pnl",   -7.5, "Phoenix",  "Live bot Apr"),
    # May 2026 — $1050 income, $700 expenses
    ("2026-05", "ingreso",  550,   "Fidel",    "Setter mayo"),
    ("2026-05", "ingreso",  500,   "AQ",        "2 cierres"),
    ("2026-05", "gasto",    180,   "Renta",     "Habitación"),
    ("2026-05", "gasto",    200,   "Comida",    ""),
    ("2026-05", "gasto",     90,   "Tools",     ""),
    ("2026-05", "gasto",    100,   "Fitness",   "Gym"),
    ("2026-05", "gasto",    130,   "Otros",     ""),
    ("2026-05", "bot_pnl",  22.3,  "Phoenix",  "Live bot May — buen run"),
    # Jun 2026 — $980 income, $690 expenses
    ("2026-06", "ingreso",  580,   "Fidel",    "Setter junio"),
    ("2026-06", "ingreso",  400,   "AQ",        "1 cierre + lead"),
    ("2026-06", "gasto",    180,   "Renta",     "Habitación"),
    ("2026-06", "gasto",    220,   "Comida",    ""),
    ("2026-06", "gasto",     80,   "Tools",     ""),
    ("2026-06", "gasto",    110,   "Fitness",   ""),
    ("2026-06", "gasto",    100,   "Otros",     ""),
    ("2026-06", "bot_pnl",    5.8, "Phoenix",  "Live bot Jun"),
]

GOALS_SEED = [
    ("Fondo de emergencia", 3000,  850,  "2026-12-31"),
    ("Laptop nueva",        1200,  400,  "2026-09-30"),
    ("Inversión crypto",    5000, 1200,  "2027-06-30"),
]


@router.post("/demo-seed")
def seed_demo():
    random.seed(42)  # deterministic
    conn = get_db()
    try:
        # ── Clear existing data ────────────────────
        conn.execute("DELETE FROM habit_entries")
        conn.execute("DELETE FROM domain_scores")
        conn.execute("DELETE FROM checkins")
        conn.execute("DELETE FROM finance_entries")
        conn.execute("DELETE FROM finance_goals")
        conn.execute("UPDATE domain_levels SET level=1, xp=0, xp_to_next=100")
        conn.execute("UPDATE streaks SET current_streak=0, longest_streak=0, last_checkin_date=NULL")
        conn.commit()

        # ── Finance entries ─────────────────────────
        for row in FINANCE_SEED:
            conn.execute(
                "INSERT INTO finance_entries (month, type, amount, category, description) VALUES (?, ?, ?, ?, ?)",
                row
            )

        # ── Goals ──────────────────────────────────
        for g in GOALS_SEED:
            conn.execute(
                "INSERT INTO finance_goals (name, target_amount, current_amount, deadline) VALUES (?, ?, ?, ?)",
                g
            )

        # ── Check-ins: past 90 days ─────────────────
        today       = date.today()
        current_str = 0
        longest_str = 0
        last_date   = None
        inserted    = 0

        for days_ago in range(89, -1, -1):  # oldest → newest
            d        = today - timedelta(days=days_ago)
            date_str = d.isoformat()

            # Skip ~25% of days (realistic gap pattern)
            if days_ago > 3 and random.random() < 0.25:
                if current_str > longest_str:
                    longest_str = current_str
                current_str = 0
                continue

            # Streak tracking
            if last_date and (d - last_date).days == 1:
                current_str += 1
            else:
                if current_str > longest_str:
                    longest_str = current_str
                current_str = 1
            last_date = d

            # Realistic habit answers (seed-based randomness)
            answers = {
                "salud": {
                    "ejercicio":      random.random() < 0.65,
                    "sueno_horas":    round(random.uniform(5.5, 8.5), 1),
                    "agua":           random.random() < 0.72,
                    "comida_limpia":  random.random() < 0.60,
                },
                "foco": {
                    "deep_work_horas": round(random.uniform(1.0, 6.0), 1),
                    "sin_redes":       random.random() < 0.55,
                },
                "dinero": {
                    "gasto_registrado": random.random() < 0.80,
                    "dentro_budget":    random.random() < 0.70,
                },
                "contenido": {
                    "post_publicado":     random.random() < 0.65,
                    "dms_enviados":       random.randint(0, 20),
                    "outreach_completado": random.random() < 0.60,
                },
            }

            # Insert checkin row
            cur = conn.execute(
                "INSERT INTO checkins (date, created_at, updated_at) VALUES (?, ?, ?)",
                (date_str, f"{date_str}T20:00:00", f"{date_str}T20:00:00")
            )
            checkin_id = cur.lastrowid

            # Insert habit entries + compute scores
            for domain, qs in answers.items():
                for key, val in qs.items():
                    if isinstance(val, bool):
                        conn.execute(
                            "INSERT INTO habit_entries (checkin_id, domain, question_key, value_bool) VALUES (?, ?, ?, ?)",
                            (checkin_id, domain, key, 1 if val else 0)
                        )
                    else:
                        conn.execute(
                            "INSERT INTO habit_entries (checkin_id, domain, question_key, value_num) VALUES (?, ?, ?, ?)",
                            (checkin_id, domain, key, val)
                        )

                score_data = calculate_domain_score(domain, qs)
                conn.execute(
                    "INSERT INTO domain_scores (checkin_id, domain, score, xp_earned) VALUES (?, ?, ?, ?)",
                    (checkin_id, domain, score_data["score"], score_data["xp"])
                )
                conn.execute(
                    "UPDATE domain_levels SET xp = xp + ?, updated_at = datetime('now') WHERE domain = ?",
                    (score_data["xp"], domain)
                )

            inserted += 1

        # ── Level-ups ────────────────────────────────
        if current_str > longest_str:
            longest_str = current_str

        for domain in ["salud", "foco", "dinero", "contenido"]:
            row   = conn.execute("SELECT xp, level, xp_to_next FROM domain_levels WHERE domain=?", (domain,)).fetchone()
            xp, level, xp_to_next = row["xp"], row["level"], row["xp_to_next"]
            while xp >= xp_to_next:
                xp        -= xp_to_next
                level     += 1
                xp_to_next = level * 100
            conn.execute(
                "UPDATE domain_levels SET xp=?, level=?, xp_to_next=?, updated_at=datetime('now') WHERE domain=?",
                (xp, level, xp_to_next, domain)
            )

        # ── Update streak ────────────────────────────
        conn.execute(
            "UPDATE streaks SET current_streak=?, longest_streak=?, last_checkin_date=?, updated_at=datetime('now')",
            (current_str, longest_str, today.isoformat())
        )

        conn.commit()
        return {
            "status":          "ok",
            "checkins_seeded": inserted,
            "finance_entries": len(FINANCE_SEED),
            "goals":           len(GOALS_SEED),
            "current_streak":  current_str,
            "longest_streak":  longest_str,
        }
    finally:
        conn.close()
