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


@router.post("/simulate-centre/{referral_id}",
             summary="Act as the receiving centre for one step (accept → appointment + info request → follow-up)")
def simulate_centre(referral_id: str):
    from ..core import add_event, add_message

    with db.tx() as conn:
        r = conn.execute("SELECT * FROM referrals WHERE id=?", (referral_id,)).fetchone()
        if not r or r["revoked_at"]:
            return {"advanced": False}
        now = db.iso()
        if r["status"] == "sent":
            conn.execute("UPDATE referrals SET status='accepted', acknowledged_at=?, updated_at=?, overdue=0 WHERE id=?", (now, now, referral_id))
            add_event(conn, referral_id, "opened", "institution")
            add_event(conn, referral_id, "accepted", "institution")
            add_message(conn, referral_id, "institution", "message",
                        text="Thank you for reaching out. A coordinator has reviewed your request. If you prefer a different safe contact time, you can update it anytime.")
        elif r["status"] == "accepted":
            conn.execute("UPDATE referrals SET status='appointment_being_arranged', updated_at=? WHERE id=?", (now, referral_id))
            add_event(conn, referral_id, "appointment_being_arranged", "institution")
            add_message(conn, referral_id, "institution", "message",
                        text="Hello, your request has been received. We are arranging a quiet appointment slot for you and will share the time here soon.")
            add_message(conn, referral_id, "institution", "appointment", data={
                "appointment_type": "Confidential Healthcare & Psychosocial Intake", "proposed_datetime": "Tomorrow, 10:00 AM – 11:00 AM",
                "location_arrival": "Addis Ababa • Private One-Stop Wing", "desk_contact": None,
                "before_attending": "No identity document or police report is required to seek initial healthcare guidance."})
            add_message(conn, referral_id, "institution", "info_request", data={
                "information_requested": "Preferred language and general availability window for medical intake.",
                "purpose": "To arrange an interpreter or appropriate staff availability.", "requirement": "optional",
                "requirement_label": "Optional — You may decline or skip"})
            add_event(conn, referral_id, "info_requested", "institution")
        elif r["status"] in ("appointment_being_arranged", "appointment_confirmed"):
            conn.execute("UPDATE referrals SET status='follow_up', updated_at=? WHERE id=?", (now, referral_id))
            add_event(conn, referral_id, "follow_up", "institution")
            add_message(conn, referral_id, "institution", "message",
                        text="Thank you for attending. We can arrange ongoing counselling or other support whenever you are ready.")
        else:
            return {"advanced": False}
    return {"advanced": True}


@router.post("/sample-referral", summary="Create a sample report already in progress; returns its private token")
def sample_referral():
    from ..core import create_case, create_referral, open_case

    content = {"incident_types": ["physical"], "region": "Addis Ababa", "when": "last_72_hours",
               "narrative": "Seeking confidential medical treatment and counselling support in Addis Ababa without police involvement.",
               "needs": ["healthcare", "psychosocial"], "contact_method": "track_messages", "safe_times": "anytime",
               "preferred_language": "am", "situational_context": "Seeking confidential medical care and counselling without police involvement"}
    _, token = create_case("report", content, category="healthcare", region="Addis Ababa", language="am", risk_level="elevated")
    case = open_case(token)
    with db.tx() as conn:
        ref = create_referral(conn, case, "menelik-ii", ["incident_types", "region", "when", "narrative", "needs"])
    simulate_centre(ref["referral_id"])
    simulate_centre(ref["referral_id"])
    return {"access_token": token, "reference": ref["reference"]}


@router.get("/institution-credentials/{institution_id}",
            summary="Demo provider credentials. In production each institution holds its own private key.")
def creds(institution_id: str):
    path = settings.demo_keys_dir / f"{institution_id}.json"
    return json.loads(path.read_text()) if path.exists() else {"error": "unknown institution"}
