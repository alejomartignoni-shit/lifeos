import os
import json
from fastapi import APIRouter, HTTPException
from pywebpush import webpush, WebPushException
from backend.database import get_db
from backend.models import PushSubscription

router = APIRouter(prefix="/api/push", tags=["push"])


def _get_vapid_keys():
    private_key = os.getenv("VAPID_PRIVATE_KEY")
    public_key = os.getenv("VAPID_PUBLIC_KEY")
    email = os.getenv("VAPID_EMAIL", "mailto:admin@lifeos.local")
    if not private_key or not public_key:
        return None
    return {"private": private_key, "public": public_key, "email": email}


@router.post("/subscribe", status_code=201)
def subscribe(body: PushSubscription):
    keys = body.keys
    conn = get_db()
    try:
        existing = conn.execute(
            "SELECT id FROM push_subscriptions WHERE endpoint=?", (body.endpoint,)
        ).fetchone()
        if existing:
            conn.execute(
                "UPDATE push_subscriptions SET p256dh=?, auth=?, active=1 WHERE endpoint=?",
                (keys.get("p256dh", ""), keys.get("auth", ""), body.endpoint)
            )
        else:
            conn.execute(
                "INSERT INTO push_subscriptions (endpoint, p256dh, auth) VALUES (?, ?, ?)",
                (body.endpoint, keys.get("p256dh", ""), keys.get("auth", ""))
            )
        conn.commit()
        return {"subscribed": True}
    finally:
        conn.close()


@router.post("/send-test")
def send_test():
    vapid = _get_vapid_keys()
    if not vapid:
        raise HTTPException(503, "VAPID keys no configuradas. Ejecutá generate_vapid.py primero.")

    conn = get_db()
    try:
        subs = conn.execute(
            "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE active=1"
        ).fetchall()
    finally:
        conn.close()

    sent = 0
    failed = 0
    for sub in subs:
        try:
            webpush(
                subscription_info={
                    "endpoint": sub["endpoint"],
                    "keys": {"p256dh": sub["p256dh"], "auth": sub["auth"]},
                },
                data=json.dumps({"title": "LifeOS Test", "body": "Push notifications funcionando ✓"}),
                vapid_private_key=vapid["private"],
                vapid_claims={"sub": vapid["email"]},
            )
            sent += 1
        except WebPushException:
            failed += 1

    return {"sent": sent, "failed": failed}


@router.get("/public-key")
def get_public_key():
    vapid = _get_vapid_keys()
    if not vapid:
        raise HTTPException(503, "VAPID keys no configuradas")
    return {"public_key": vapid["public"]}
