"""Safety features: structured risk check, duress phrase, trusted contact, safety check-in timer."""

import json

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from .. import crypto, db
from ..content import MINIMUM_FIELDS
from ..core import build_shared_view, evidence_certificates, get_institution_row, open_case
from ..risk import SAFETY_QUESTIONS, SafetyCheck, score_check

router = APIRouter(tags=["Safety"])


@router.get("/safety/check", summary="Questions for the confidential safety check")
def safety_questions():
    return {"questions": SAFETY_QUESTIONS,
            "notice": "Answers are not stored unless you save them to your case. This is a guide, not a diagnosis."}


@router.post("/safety/check", summary="Score the safety check and get a personal safety plan (nothing stored)")
def safety_check(check: SafetyCheck):
    return score_check(check)


@router.post("/me/safety/check", summary="Score and save the risk level to her case")
def safety_check_save(check: SafetyCheck, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    result = score_check(check)
    with db.tx() as conn:
        conn.execute("UPDATE cases SET risk_level=? WHERE id=?", (result["level"], case.id))
    return result


class DuressSetup(BaseModel):
    duress_phrase: str = Field(..., min_length=4, max_length=100,
                               description="Typing this in Track shows 'no record' and silently alerts the trusted contact")
    trusted_contact_phone: str = Field(..., min_length=7, max_length=20)
    coded_message: str = Field("Hi, can you bring the buna tomorrow?", max_length=160,
                               description="An ordinary-looking SMS her contact knows means 'I need help'")


@router.put("/me/safety/duress", summary="Set duress phrase + trusted contact + coded message")
def set_duress(body: DuressSetup, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    h = crypto.phrase_hash(body.duress_phrase)
    if crypto.phrase_hash(x_mela_token) == h or crypto.token_hash(body.duress_phrase) == case.row["token_hash"]:
        raise HTTPException(422, "Duress phrase must differ from your token")
    with db.tx() as conn:
        clash = conn.execute("SELECT case_id FROM safety WHERE duress_hash=? AND case_id<>?", (h, case.id)).fetchone()
        if clash:
            raise HTTPException(422, "Choose a more unique phrase")
        conn.execute(
            """INSERT INTO safety (case_id, duress_hash, trusted_contact, coded_message) VALUES (?,?,?,?)
               ON CONFLICT(case_id) DO UPDATE SET duress_hash=excluded.duress_hash,
               trusted_contact=excluded.trusted_contact, coded_message=excluded.coded_message""",
            (case.id, h, crypto.server_encrypt(body.trusted_contact_phone), body.coded_message))
    return {"duress_phrase_set": True,
            "how_it_works": "If someone forces you to check your request, type your duress phrase instead of your token. "
                            "Mela will show 'No record found' and quietly text your trusted contact your coded message."}


class CheckinTimer(BaseModel):
    interval_minutes: int = Field(..., ge=5, le=60 * 24 * 14)
    release_to_institution: str | None = Field(None, description="Institution to receive a prepared referral if she misses the check-in")
    release_fields: list[str] = Field(default_factory=lambda: list(MINIMUM_FIELDS))
    consent: bool = False


@router.put("/me/safety/checkin", summary="Safety check-in timer: if she doesn't check in, help is sent")
def set_checkin(body: CheckinTimer, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    sealed = None
    if body.release_to_institution:
        if not body.consent:
            raise HTTPException(422, "Explicit consent is required for an automatic release")
        with db.tx() as conn:
            inst = get_institution_row(conn, body.release_to_institution)
            view = build_shared_view(case.content, case.row, body.release_fields, evidence_certificates(conn, case.id))
            view["_meta"] = {"released_because": "survivor missed a pre-arranged safety check-in", "via": "Mela"}
            sealed = crypto.seal_for_institution(inst["public_key"], view)
    due = db.in_minutes(body.interval_minutes)
    with db.tx() as conn:
        conn.execute(
            """INSERT INTO safety (case_id, checkin_due_at, checkin_interval_minutes, pending_release,
                   pending_release_institution, pending_release_fields) VALUES (?,?,?,?,?,?)
               ON CONFLICT(case_id) DO UPDATE SET checkin_due_at=excluded.checkin_due_at,
               checkin_interval_minutes=excluded.checkin_interval_minutes, pending_release=excluded.pending_release,
               pending_release_institution=excluded.pending_release_institution,
               pending_release_fields=excluded.pending_release_fields""",
            (case.id, due, body.interval_minutes, sealed, body.release_to_institution, json.dumps(body.release_fields)))
    return {"checkin_due_at": due, "will_release_to": body.release_to_institution,
            "how_it_works": "Check in before the time runs out to reset it. If you don't, Mela sends your prepared "
                            "request and texts your trusted contact."}


@router.post("/me/safety/checkin", summary="'I'm safe': reset the timer")
def checkin(x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        row = conn.execute("SELECT checkin_interval_minutes FROM safety WHERE case_id=?", (case.id,)).fetchone()
        if not row or not row["checkin_interval_minutes"]:
            raise HTTPException(404, "No check-in timer set")
        due = db.in_minutes(row["checkin_interval_minutes"])
        conn.execute("UPDATE safety SET checkin_due_at=? WHERE case_id=?", (due, case.id))
    return {"checkin_due_at": due}


@router.delete("/me/safety/checkin", summary="Cancel the check-in timer")
def cancel_checkin(x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        conn.execute("UPDATE safety SET checkin_due_at=NULL, pending_release=NULL, checkin_interval_minutes=NULL "
                     "WHERE case_id=?", (case.id,))
    return {"cancelled": True}
