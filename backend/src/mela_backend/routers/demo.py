"""Demo-only helpers (enabled when MELA_DEMO=true). Lets the pitch show background effects
instantly: the SMS outbox, the scheduler, and demo provider credentials."""

import json
from datetime import timedelta

from fastapi import APIRouter

from .. import db
from ..config import settings
from ..core import run_scheduled_jobs

router = APIRouter(prefix="/demo", tags=["Demo only"])


@router.get("/outbox", summary="SMS that would have been sent (recipient masked)")
def outbox():
    with db.tx() as conn:
        return [dict(r) for r in conn.execute("SELECT * FROM outbox ORDER BY id DESC LIMIT 50").fetchall()]


@router.post("/run-scheduler", summary="Run background jobs now (overdue referrals, missed check-ins, retention)")
def run_now():
    return run_scheduled_jobs()


@router.post("/fast-forward-checkins", summary="Make pending check-ins due and unanswered referrals overdue, then run jobs")
def fast_forward():
    with db.tx() as conn:
        conn.execute("UPDATE safety SET checkin_due_at=? WHERE checkin_due_at IS NOT NULL",
                     (db.iso(db.now() - timedelta(minutes=1)),))
        conn.execute("UPDATE referrals SET overdue=1 WHERE status='sent' AND revoked_at IS NULL")
    return run_scheduled_jobs()


@router.post("/seed-activity", summary="Create SYNTHETIC cases/referrals so the insights dashboard has data")
def seed_activity(n: int = 40):
    import random

    from ..core import alternatives_for, create_case, create_referral, open_case

    rng = random.Random(7)
    regions = ["Addis Ababa"] * 5 + ["Oromia"] * 4 + ["Amhara"] * 3 + ["Sidama"] * 2 + ["Tigray", "Somali"]
    needs = ["healthcare"] * 3 + ["legal"] * 3 + ["psychosocial"] * 2 + ["shelter"] * 2 + ["economic"]
    created = 0
    for _ in range(min(n, 300)):
        need, region = rng.choice(needs), rng.choice(regions)
        kind = rng.choice(["assistance", "report", "report"])
        _, token = create_case(kind, {"needs": [need], "synthetic": True}, category=need, region=region,
                               language=rng.choice(["am", "am", "am", "en"]),
                               risk_level=rng.choice(["standard", "standard", "elevated", "high"]),
                               channel=rng.choice(["web", "web", "ussd"]))
        case = open_case(token)
        with db.tx() as conn:
            alts = alternatives_for(conn, need, region, limit=1)
            if alts:
                ref = create_referral(conn, case, alts[0]["id"], ["category", "region"])
                status = rng.choice(["sent", "accepted", "appointment_being_arranged", "follow_up", "closed"])
                hours = rng.uniform(0.5, 60)
                conn.execute("UPDATE referrals SET status=?, acknowledged_at=? WHERE id=?",
                             (status, None if status == "sent" else db.iso(db.now() + timedelta(hours=hours)),
                              ref["referral_id"]))
        created += 1
    return {"created_synthetic_cases": created}


@router.get("/institution-credentials/{institution_id}",
            summary="Demo provider credentials. In production each institution holds its own private key.")
def creds(institution_id: str):
    path = settings.demo_keys_dir / f"{institution_id}.json"
    return json.loads(path.read_text()) if path.exists() else {"error": "unknown institution"}
