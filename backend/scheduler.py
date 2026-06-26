import os
import json
from datetime import date

from apscheduler.schedulers.background import BackgroundScheduler
from pywebpush import webpush, WebPushException

from backend.database import get_db


def _send_daily_push():
    private_key = os.getenv("VAPID_PRIVATE_KEY")
    email = os.getenv("VAPID_EMAIL", "mailto:admin@lifeos.local")
    if not private_key:
        return

    today = date.today().isoformat()
    conn = get_db()
    try:
        streak_row = conn.execute("SELECT current_streak FROM streaks LIMIT 1").fetchone()
        streak = streak_row["current_streak"] if streak_row else 0
        today_done = conn.execute(
            "SELECT id FROM checkins WHERE date=?", (today,)
        ).fetchone() is not None
        subs = conn.execute(
            "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE active=1"
        ).fetchall()
    finally:
        conn.close()

    if today_done:
        body = f"¡Check-in completado! 🔥 Racha: {streak} días"
    else:
        body = f"¡Hacé tu check-in diario! Racha actual: {streak} días 🎯"

    for sub in subs:
        try:
            webpush(
                subscription_info={
                    "endpoint": sub["endpoint"],
                    "keys": {"p256dh": sub["p256dh"], "auth": sub["auth"]},
                },
                data=json.dumps({"title": "LifeOS", "body": body}),
                vapid_private_key=private_key,
                vapid_claims={"sub": email},
            )
        except WebPushException:
            pass


def start_scheduler():
    push_hour = int(os.getenv("PUSH_HOUR", 21))
    scheduler = BackgroundScheduler()
    scheduler.add_job(_send_daily_push, "cron", hour=push_hour, minute=0)
    scheduler.start()
