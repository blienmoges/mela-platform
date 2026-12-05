"""Provider (institution) portal: referral inbox, open a referral, update status, update capacity.

Auth: X-Institution-Id + X-Institution-Secret.
Decryption needs the institution's private key. In production it never leaves the provider's
device (decryption happens in their browser/app). For this prototype the provider sends it in
X-Institution-Private-Key; it is used in memory for that request only and never stored.
"""

import json
from typing import Literal

from fastapi import APIRouter, Depends, Form, Header, HTTPException
from pydantic import BaseModel, Field

from .. import crypto, db
from fastapi.responses import Response

from ..core import add_event, add_message, open_as_institution_safe, referral_status_view

router = APIRouter(prefix="/provider", tags=["Provider portal"])


def institution_auth(x_institution_id: str = Header(...), x_institution_secret: str = Header(...)) -> str:
    with db.tx() as conn:
        row = conn.execute("SELECT api_secret_hash FROM institutions WHERE id=?", (x_institution_id,)).fetchone()
    if not row or not crypto.constant_eq(row["api_secret_hash"], crypto.secret_hash(x_institution_secret)):
        raise HTTPException(401, "Invalid institution credentials")
    return x_institution_id


@router.get("/referrals", summary="Referral inbox (metadata only, nothing decrypted)")
def inbox(inst_id: str = Depends(institution_auth), status: str | None = None):
    with db.tx() as conn:
        q = "SELECT * FROM referrals WHERE institution_id=? AND revoked_at IS NULL"
        args: list = [inst_id]
        if status:
            q += " AND status=?"
            args.append(status)
        rows = conn.execute(q + " ORDER BY created_at DESC", args).fetchall()
        return [{"referral_id": r["id"], "reference": r["reference"], "status": r["status"], "category": r["category"], "region": r["region"],
                 "created_at": r["created_at"], "expires_at": r["expires_at"], "overdue": bool(r["overdue"]),
                 "safety_alert": bool(r["safety_alert"]),
                 "shared_fields": json.loads(r["shared_fields"])} for r in rows]


@router.get("/referrals/{referral_id}", summary="Open a referral (decrypts what she chose to share; she sees that you opened it)")
def open_referral(referral_id: str, inst_id: str = Depends(institution_auth),
                  x_institution_private_key: str = Header(...)):
    with db.tx() as conn:
        r = conn.execute("SELECT * FROM referrals WHERE id=? AND institution_id=?", (referral_id, inst_id)).fetchone()
        if not r:
            raise HTTPException(404, "Referral not found")
        if r["revoked_at"] or not r["sealed_payload"]:
            raise HTTPException(410, "The survivor withdrew consent. This referral can no longer be opened.")
        if db.parse(r["expires_at"]) < db.now():
            raise HTTPException(410, "Access to this referral has expired")
        payload = open_as_institution_safe(x_institution_private_key, r["sealed_payload"])
        add_event(conn, referral_id, "opened", "institution")
        if r["status"] == "sent":
            conn.execute("UPDATE referrals SET acknowledged_at=COALESCE(acknowledged_at, ?), updated_at=?, overdue=0 WHERE id=?",
                         (db.iso(), db.iso(), referral_id))
    safety = ("SAFETY ALERT: she may be under pressure. Someone may have forced her to withdraw this request. "
              "Keep helping, contact her only through her safe channel and safe times, and never mention Mela "
              "or this referral in front of others.") if r["safety_alert"] else None
    return {"referral_id": referral_id, "safety_alert": safety, "shared_by_survivor": payload,
            "handling_rules": ["Use only for the support she requested", "Do not contact police unless she asks",
                               "Contact her only through the safe contact and safe times she gave"]}


class StatusUpdate(BaseModel):
    status: Literal["accepted", "appointment_being_arranged", "follow_up", "closed", "declined"]
    message_for_survivor: str | None = Field(None, max_length=280,
                                             description="Short, non-identifying note she sees when tracking")


@router.post("/referrals/{referral_id}/status", summary="Update referral status (closes the loop for the survivor)")
def update_status(referral_id: str, body: StatusUpdate, inst_id: str = Depends(institution_auth)):
    with db.tx() as conn:
        r = conn.execute("SELECT * FROM referrals WHERE id=? AND institution_id=?", (referral_id, inst_id)).fetchone()
        if not r:
            raise HTTPException(404, "Referral not found")
        if r["revoked_at"]:
            raise HTTPException(410, "Consent withdrawn")
        conn.execute("UPDATE referrals SET status=?, updated_at=?, message_for_survivor=COALESCE(?, message_for_survivor), "
                     "acknowledged_at=COALESCE(acknowledged_at, ?), overdue=0 WHERE id=?",
                     (body.status, db.iso(), body.message_for_survivor, db.iso(), referral_id))
        add_event(conn, referral_id, body.status, "institution")
        if body.message_for_survivor:
            add_message(conn, referral_id, "institution", "message", text=body.message_for_survivor)
        r = conn.execute("SELECT * FROM referrals WHERE id=?", (referral_id,)).fetchone()
        return referral_status_view(conn, r)


def _own_active(conn, referral_id: str, inst_id: str):
    r = conn.execute("SELECT * FROM referrals WHERE id=? AND institution_id=?", (referral_id, inst_id)).fetchone()
    if not r:
        raise HTTPException(404, "Referral not found")
    if r["revoked_at"]:
        raise HTTPException(410, "The survivor withdrew consent")
    return r


class Message(BaseModel):
    text: str = Field(..., min_length=1, max_length=500, description="Safely worded. Never mention violence or Mela by name.")


@router.post("/referrals/{referral_id}/messages", status_code=201, summary="Post a safely worded message she sees in Track")
def post_message(referral_id: str, body: Message, inst_id: str = Depends(institution_auth)):
    with db.tx() as conn:
        _own_active(conn, referral_id, inst_id)
        mid = add_message(conn, referral_id, "institution", "message", text=body.text)
        add_event(conn, referral_id, "centre_message", "institution")
    return {"message_id": mid}


class InfoRequest(BaseModel):
    information_requested: str = Field(..., max_length=300)
    purpose: str = Field(..., max_length=300)
    requirement: Literal["optional"] = "optional"


@router.post("/referrals/{referral_id}/info-requests", status_code=201, summary="M24D: ask for optional additional information")
def info_request(referral_id: str, body: InfoRequest, inst_id: str = Depends(institution_auth)):
    with db.tx() as conn:
        _own_active(conn, referral_id, inst_id)
        mid = add_message(conn, referral_id, "institution", "info_request",
                          data={**body.model_dump(), "requirement_label": "Optional — You may decline or skip"})
        add_event(conn, referral_id, "info_requested", "institution")
    return {"request_id": mid}


class Appointment(BaseModel):
    appointment_type: str = Field(..., max_length=120)
    proposed_datetime: str = Field(..., max_length=120)
    location_arrival: str = Field(..., max_length=300, description="General area + private entrance; never shelter addresses")
    desk_contact: str | None = Field(None, max_length=120)
    before_attending: str = Field("No identity document or police report is required to seek initial healthcare guidance.", max_length=300)


@router.post("/referrals/{referral_id}/appointment", status_code=201, summary="M24E: propose an appointment")
def propose_appointment(referral_id: str, body: Appointment, inst_id: str = Depends(institution_auth)):
    with db.tx() as conn:
        _own_active(conn, referral_id, inst_id)
        mid = add_message(conn, referral_id, "institution", "appointment", data=body.model_dump())
        conn.execute("UPDATE referrals SET status='appointment_being_arranged', updated_at=? WHERE id=?", (db.iso(), referral_id))
        add_event(conn, referral_id, "appointment_being_arranged", "institution")
    return {"appointment_id": mid}


@router.get("/referrals/{referral_id}/thread", summary="Messages, contact updates and answers from her (decrypted with your key)")
def thread(referral_id: str, inst_id: str = Depends(institution_auth), x_institution_private_key: str = Header(...)):
    with db.tx() as conn:
        _own_active(conn, referral_id, inst_id)
        rows = conn.execute("SELECT * FROM referral_messages WHERE referral_id=? ORDER BY id", (referral_id,)).fetchall()
    out = []
    for m in rows:
        item = {"id": m["id"], "sender": m["sender"], "kind": m["kind"], "at": m["created_at"], "parent_id": m["parent_id"]}
        if m["text"]:
            item["text"] = m["text"]
        if m["data"]:
            item["data"] = json.loads(m["data"])
        if m["sealed"]:
            item["content"] = open_as_institution_safe(x_institution_private_key, m["sealed"])
        out.append(item)
    return out


@router.get("/referrals/{referral_id}/attachments/{evidence_id}", summary="Download an attachment she authorized (decrypted with your key)")
def attachment(referral_id: str, evidence_id: str, inst_id: str = Depends(institution_auth),
               x_institution_private_key: str = Header(...)):
    from .. import crypto as c
    with db.tx() as conn:
        _own_active(conn, referral_id, inst_id)
        a = conn.execute("SELECT * FROM referral_attachments WHERE referral_id=? AND evidence_id=?", (referral_id, evidence_id)).fetchone()
        if not a:
            raise HTTPException(404, "Not shared with you")
        add_event(conn, referral_id, "attachment_opened", "institution")
    meta = open_as_institution_safe(x_institution_private_key, a["sealed_meta"])
    try:
        data = c.open_bytes_as_institution(x_institution_private_key, a["sealed_file"])
    except Exception:
        raise HTTPException(403, "This key cannot open the attachment") from None
    return Response(data, media_type=meta.get("mime") or "application/octet-stream",
                    headers={"Cache-Control": "no-store", "X-Evidence-SHA256": meta.get("sha256", "")})


class CapacityUpdate(BaseModel):
    status: Literal["available", "limited", "full", "unknown"]
    note: str | None = Field(None, max_length=140)


@router.put("/capacity", summary="Update live availability shown in the directory")
def update_capacity(body: CapacityUpdate, inst_id: str = Depends(institution_auth)):
    with db.tx() as conn:
        conn.execute("UPDATE institutions SET capacity_status=?, capacity_note=?, capacity_updated_at=? WHERE id=?",
                     (body.status, body.note, db.iso(), inst_id))
    return {"institution_id": inst_id, "capacity": body.model_dump()}


# ---------------------------------------------------------------- SMS capacity updates (offline-friendly)

sms_router = APIRouter(tags=["SMS & USSD"])

_SMS_WORDS = {"AVAILABLE": "available", "OPEN": "available", "LIMITED": "limited", "FULL": "full",
              "ክፍት": "available", "ውስን": "limited", "ሙሉ": "full"}


@sms_router.post("/sms/inbound", summary="Africa's Talking inbound SMS: shelter staff text 'FULL' / 'LIMITED 2 beds' / 'OPEN'")
def sms_inbound(from_: str = Form(..., alias="from"), text: str = Form(...)):
    word, _, note = text.strip().partition(" ")
    status = _SMS_WORDS.get(word.upper()) or _SMS_WORDS.get(word)
    with db.tx() as conn:
        inst = conn.execute("SELECT id FROM institutions WHERE sms_phone_hash=?", (crypto.phrase_hash(from_),)).fetchone()
        if not inst or not status:
            return {"ok": False}
        conn.execute("UPDATE institutions SET capacity_status=?, capacity_note=?, capacity_updated_at=? WHERE id=?",
                     (status, note[:140] or None, db.iso(), inst["id"]))
    return {"ok": True, "institution_id": inst["id"], "status": status}


@router.put("/sms-phone", summary="Register the staff phone allowed to send SMS capacity updates")
def register_sms_phone(body: dict, inst_id: str = Depends(institution_auth)):
    phone = str(body.get("phone", "")).strip()
    if len(phone) < 7:
        raise HTTPException(422, "phone required")
    with db.tx() as conn:
        conn.execute("UPDATE institutions SET sms_phone_hash=? WHERE id=?", (crypto.phrase_hash(phone), inst_id))
    return {"registered": True}
