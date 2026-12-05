"""Survivor-facing flows, matching the design screens:

* M21/M22 Request assistance without reporting + review
* M13-M20 / M34-M41 Report an incident (quick or 8-step guided): preview -> consent -> submit.
  Files stay on her device until she confirms; the final submit is one multipart call.
* M23/M23A Track My Request with privacy-preserving access states and throttling
* M24-M27A Referral status, progress, messages, appointment, information requests,
  change contact, authorized scope, withdraw, multiple requests
* Tell-It-Once: share chosen fields and attachments with another institution, no retelling

The private access token travels in the X-Mela-Token header or a POST body, never in a URL.
"""

import json
from datetime import timedelta
from typing import Literal

from fastapi import APIRouter, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, Field, ValidationError

from .. import crypto, db
from ..config import settings
from ..content import (
    CONTACT_METHODS,
    MINIMUM_FIELDS,
    REGIONS,
    REPORT_SCHEMA,
    SHAREABLE_FIELDS,
    WITHDRAW_REASONS,
)
from ..core import (
    PERPETRATOR_RELATIONSHIPS,
    CaseSession,
    alternatives_for,
    blocked_institutions,
    add_event,
    add_message,
    build_shared_view,
    coverage_note,
    create_case,
    create_referral,
    describe_sharing,
    effective_status,
    erase_case,
    evidence_certificates,
    get_institution_row,
    ledger_append,
    new_id,
    open_case,
    referral_status_view,
    trigger_duress,
)
from ..risk import assess_text

router = APIRouter(tags=["Survivor"])

TOKEN_NOTICE = ("Keep this token private when safe to do so. Mela does not automatically save, email, or text this token, "
                "and cannot recover it.")
NOT_SHARED_ALWAYS = ["Your name or identity", "Police or other agencies", "Your device or IP address"]
LANG = {"am": "Amharic", "en": "English", "om": "Afaan Oromoo", "ti": "Tigrinya", "so": "Somali"}
ALLOWED_MEDIA = {"image/jpeg", "image/png", "image/webp", "image/heic", "audio/mpeg", "audio/mp4", "audio/x-m4a",
                 "audio/m4a", "audio/ogg", "audio/webm", "audio/wav", "audio/x-wav", "video/mp4", "video/webm",
                 "video/quicktime", "application/pdf", "text/plain"}


def _inst(conn, inst_id: str) -> dict:
    return json.loads(get_institution_row(conn, inst_id)["data"])


# ================================================================ assistance without report (M21, M22)

class AssistanceRequest(BaseModel):
    category: Literal["healthcare", "legal", "psychosocial", "protection", "shelter", "economic", "rehabilitation", "remote"]
    institution_id: str
    region: str | None = None
    preferred_language: str = "am"
    safe_contact: str | None = Field(None, max_length=200)
    note: str | None = Field(None, max_length=1000)


class AssistanceSubmit(AssistanceRequest):
    consent: bool = Field(..., description="She ticked the consent box on the review screen")


def _assistance_fields(req: AssistanceRequest) -> list[str]:
    fields = list(MINIMUM_FIELDS)
    if req.safe_contact:
        fields.append("safe_contact")
    if req.note:
        fields.append("preferences")
    return fields


@router.post("/assistance/review", summary="M22: exactly what will be shared, before consent")
def review_assistance(req: AssistanceRequest):
    if req.region and req.region not in REGIONS:
        raise HTTPException(422, "Unknown region")
    with db.tx() as conn:
        inst = _inst(conn, req.institution_id)
    lang = LANG.get(req.preferred_language, req.preferred_language)
    return {
        "requested_service": f"{req.category.capitalize()} assistance ({lang})",
        "receiving_institution": {"id": inst["id"], "name": inst["name"]},
        "summary": (f"Requested support category ({req.category}), broad region ({req.region or 'not given'}), "
                    f"and preferred language ({lang}). No incident report or narrative is shared."),
        "safe_contact": req.safe_contact or "Not provided — nothing shared",
        "note": req.note or "Not provided — nothing shared",
        "shared_fields": [{"field": f, "label": SHAREABLE_FIELDS[f]} for f in _assistance_fields(req)],
        "not_shared": ["Any incident details", *NOT_SHARED_ALWAYS],
        "coverage_note": coverage_note(inst, [req.category]),
        "consent_text": f"I agree to share this limited support request with {inst['name']}.",
    }


@router.post("/assistance", status_code=201, summary="Submit an assistance request (creates a consented referral)")
def submit_assistance(req: AssistanceSubmit):
    if not req.consent:
        raise HTTPException(422, "Explicit consent is required before anything is shared")
    review_assistance(req)
    content = {"preferred_language": req.preferred_language, "safe_contact": req.safe_contact,
               "preferences": req.note, "needs": [req.category]}
    _, token = create_case("assistance", content, category=req.category, region=req.region, language=req.preferred_language)
    case = open_case(token)
    with db.tx() as conn:
        ref = create_referral(conn, case, req.institution_id, _assistance_fields(req))
    return {"access_token": token, "token_notice": TOKEN_NOTICE, "referral": ref,
            "feature_phone_tracking": {"short_code": ref["short_code"], "pin": ref["pin"],
                                       "how": "On a basic phone: dial the Mela USSD code, press 7, then 3."}}


# ================================================================ incident report (M13-M20, M34-M41)

class IncidentReport(BaseModel):
    mode: Literal["quick", "guided"] = "guided"
    incident_types: list[str] = []
    when: str | None = None
    region: str | None = None
    situational_context: str | None = None
    contact_method: str | None = None
    safe_contact: str | None = Field(None, max_length=200)
    safe_times: str | None = Field(None, max_length=200)
    narrative: str | None = Field(None, max_length=20000)
    needs: list[str] = []
    preferred_language: str = "am"
    preferences: str | None = Field(None, max_length=1000)
    perpetrator_relationship: str | None = Field(None, description="Who hurt her: see GET /reports/relationships")
    perpetrator_has_access: bool | None = None
    avoid_institutions: list[str] = Field(default_factory=list, max_length=20,
                                          description="Institutions the person who hurt her works at or controls: never sent there")


class AttachmentRef(BaseModel):
    filename: str
    mime: str | None = None
    size_bytes: int | None = None
    duration: str | None = None
    include: bool = True


class ShareChoice(BaseModel):
    institution_id: str
    fields: list[str] | None = Field(None, description="Default: every field she filled in")
    expires_in_days: int = Field(30, ge=1, le=180)


class ReportPreview(BaseModel):
    report: IncidentReport
    share: ShareChoice | None = None
    attachments: list[AttachmentRef] = []


def _provided_fields(rep: IncidentReport) -> list[str]:
    fields = []
    for f in ["incident_types", "region", "when", "situational_context", "narrative", "needs", "preferred_language",
              "contact_method", "safe_contact", "safe_times", "preferences", "perpetrator_relationship"]:
        if getattr(rep, f, None) not in (None, "", []):
            fields.append(f)
    return fields


def _validate_report(rep: IncidentReport) -> None:
    if rep.region and rep.region not in REGIONS:
        raise HTTPException(422, "Unknown region")
    if rep.contact_method and rep.contact_method not in {c["id"] for c in CONTACT_METHODS}:
        raise HTTPException(422, "Unknown contact method")
    if rep.perpetrator_relationship and rep.perpetrator_relationship not in {r["id"] for r in PERPETRATOR_RELATIONSHIPS}:
        raise HTTPException(422, "Unknown relationship")


@router.get("/reports/relationships", summary="'Who hurt you?' options; police/official and named institutions are never sent her report")
def relationships():
    return PERPETRATOR_RELATIONSHIPS


@router.get("/reports/schema", summary="8-step guided report: steps, options, labels (all optional)")
def report_schema():
    return REPORT_SCHEMA


@router.post("/reports/preview", summary="M18/M19/M41: sharing summary, coverage note and consent text (nothing stored)")
def report_preview(body: ReportPreview):
    rep = body.report
    _validate_report(rep)
    risk = assess_text(rep.narrative or "", rep)
    out = {"risk": risk, "nothing_shared_yet": True}
    if not body.share:
        return out
    fields = body.share.fields or _provided_fields(rep)
    unknown = [f for f in fields if f not in SHAREABLE_FIELDS]
    if unknown:
        raise HTTPException(422, f"Unknown fields: {', '.join(unknown)}")
    with db.tx() as conn:
        inst = _inst(conn, body.share.institution_id)
    included = [a for a in body.attachments if a.include]
    excluded = [a for a in body.attachments if not a.include]
    will = [SHAREABLE_FIELDS[f] for f in fields if getattr(rep, f, None) not in (None, "", [])]
    if included:
        will.append(f"{len(included)} attachment(s): " + ", ".join(a.filename for a in included))
    wont = [f"Excluded attachment: {a.filename}" for a in excluded] + NOT_SHARED_ALWAYS
    wont += [v for k, v in SHAREABLE_FIELDS.items() if k not in fields and getattr(rep, k, None) not in (None, "", [])]
    scope = ", ".join(will) or "nothing beyond the referral itself"
    out.update({
        "receiving_institution": {"id": inst["id"], "name": inst["name"], "categories": inst["categories"]},
        "sharing_summary": {"will_be_shared": will, "will_not_be_shared": wont},
        "coverage_note": coverage_note(inst, rep.needs),
        "consent": {
            "receiving_institution": f"Only {inst['name']}. No other organization or police agency is notified.",
            "purpose": "So the receiving institution can review your requested support and prepare appropriate care.",
            "exact_scope": scope,
            "withdrawal": ("You may withdraw anytime using your private token. Withdrawal destroys Mela's sealed copy, "
                           "but cannot automatically erase records the institution already received."),
            "checkbox_text": f"I understand what information will be shared with {inst['name']} and explicitly authorize submitting this referral.",
            "renewal_rule": "Changing the institution or information-sharing scope requires renewed consent.",
        },
    })
    return out


async def _store_evidence(case: CaseSession, files: list[UploadFile], captions: list[str] | None = None) -> list[dict]:
    stored = []
    for i, f in enumerate(files):
        if f.content_type not in ALLOWED_MEDIA:
            raise HTTPException(415, f"Unsupported file type {f.content_type}")
        data = await f.read()
        if len(data) > settings.max_upload_mb * 1024 * 1024:
            raise HTTPException(413, f"{f.filename} is larger than {settings.max_upload_mb} MB")
        digest = crypto.sha256_hex(data)
        ev_id = new_id("ev")
        settings.evidence_dir.mkdir(parents=True, exist_ok=True)
        (settings.evidence_dir / f"{ev_id}.bin").write_bytes(crypto.encrypt_bytes(case.key, data))
        meta = {"filename": f.filename, "mime": f.content_type, "caption": (captions or [""] * len(files))[i] if captions else ""}
        with db.tx() as conn:
            seq, at, _ = ledger_append(conn, digest)
            conn.execute("INSERT INTO evidence (id, case_id, sha256, size_bytes, meta, ledger_seq, created_at) VALUES (?,?,?,?,?,?,?)",
                         (ev_id, case.id, digest, len(data), crypto.encrypt_json(case.key, meta), seq, at))
        stored.append({"evidence_id": ev_id, "filename": f.filename, "sha256": digest, "recorded_at": at})
    return stored


@router.post("/reports", status_code=201,
             summary="Submit a report (multipart): `report` JSON, optional `share` JSON, `files`, `include` flags, `consent`")
async def submit_report(
    report: str = Form(..., description="IncidentReport as JSON"),
    share: str | None = Form(None, description="ShareChoice as JSON. Omit to save without sharing."),
    consent: bool = Form(False),
    include: str | None = Form(None, description='JSON list of booleans, one per file: include in this referral?'),
    files: list[UploadFile] = File(default=[]),
):
    try:
        rep = IncidentReport.model_validate_json(report)
        choice = ShareChoice.model_validate_json(share) if share else None
    except ValidationError as e:
        raise HTTPException(422, json.loads(e.json())) from None
    _validate_report(rep)
    if choice and not consent:
        raise HTTPException(422, "Explicit informed consent is required before anything is shared")
    flags = json.loads(include) if include else [True] * len(files)
    if len(flags) != len(files):
        raise HTTPException(422, "`include` must have one entry per file")

    risk = assess_text(rep.narrative or "", rep)
    category = next((n for n in rep.needs if n != "not_sure"), None)
    _, token = create_case("report", rep.model_dump(), category=category, region=rep.region,
                           language=rep.preferred_language, risk_level=risk["level"])
    case = open_case(token)
    stored = await _store_evidence(case, files) if files else []
    referral = None
    if choice:
        fields = choice.fields or _provided_fields(rep)
        ev_ids = [s["evidence_id"] for s, inc in zip(stored, flags) if inc]
        with db.tx() as conn:
            referral = create_referral(conn, case, choice.institution_id, fields,
                                       expires_in_days=choice.expires_in_days, evidence_ids=ev_ids)
    return {"access_token": token, "token_notice": TOKEN_NOTICE, "risk": risk, "referral": referral,
            "attachments": stored,
            "status_label": "Referral sent securely" if referral else "Saved privately. Nothing has been shared."}


# ================================================================ my case

@router.get("/me", summary="M27A: unlock with the private token; all independently authorized requests")
def my_case(x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        refs = conn.execute("SELECT * FROM referrals WHERE case_id=? ORDER BY created_at", (case.id,)).fetchall()
        referrals = [referral_status_view(conn, r, case.key) for r in refs]
        evidence = conn.execute("SELECT id, meta, created_at FROM evidence WHERE case_id=?", (case.id,)).fetchall()
        safety = conn.execute("SELECT duress_hash, checkin_due_at FROM safety WHERE case_id=?", (case.id,)).fetchone()
    return {
        "case_id": case.id, "kind": case.row["kind"], "created_day": case.row["created_day"],
        "risk_level": case.row["risk_level"], "content": case.content, "referrals": referrals,
        "attachments": [{"evidence_id": e["id"], "recorded_at": e["created_at"], **crypto.decrypt_json(case.key, e["meta"])}
                        for e in evidence],
        "retain_until": case.row["retain_until"],
        "safety": {"duress_phrase_set": bool(safety and safety["duress_hash"]),
                   "checkin_due_at": safety["checkin_due_at"] if safety else None},
        "linking_note": "Each referral is authorized separately. Mela never links records or shares between institutions without your consent.",
    }


@router.delete("/me", summary="Erase everything: case, referrals, evidence. Cannot be undone.")
def erase_me(x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    erase_case(case.id)
    return {"erased": True}


def _my_ref(conn, case: CaseSession, referral_id: str):
    ref = conn.execute("SELECT * FROM referrals WHERE id=? AND case_id=?", (referral_id, case.id)).fetchone()
    if not ref:
        raise HTTPException(404, "Referral not found")
    return ref


def _active(ref) -> None:
    if effective_status(ref) in ("withdrawn", "expired"):
        raise HTTPException(409, "This request is no longer active")


@router.get("/me/referrals/{referral_id}", summary="M24/M24B: progress, messages, appointment, authorized scope")
def referral_detail(referral_id: str, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        view = referral_status_view(conn, _my_ref(conn, case, referral_id), case.key)
    # Authorized text description for her scope view (M24B), from her own encrypted copy.
    if any(f["field"] == "narrative" for f in view["authorized_scope"]["fields"]):
        view["authorized_scope"]["text_description"] = case.content.get("narrative")
    return view


@router.get("/me/referrals/{referral_id}/attachments/{evidence_id}", summary="Play preview of an authorized attachment (her copy)")
def attachment_preview(referral_id: str, evidence_id: str, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        _my_ref(conn, case, referral_id)
        ev = conn.execute("SELECT meta FROM evidence WHERE id=? AND case_id=?", (evidence_id, case.id)).fetchone()
    if not ev:
        raise HTTPException(404, "Not found")
    meta = crypto.decrypt_json(case.key, ev["meta"])
    data = crypto.decrypt_bytes(case.key, (settings.evidence_dir / f"{evidence_id}.bin").read_bytes())
    return Response(data, media_type=meta["mime"], headers={"Cache-Control": "no-store"})


class SafeNote(BaseModel):
    text: str = Field(..., min_length=1, max_length=500)


@router.post("/me/referrals/{referral_id}/messages", status_code=201, summary="M24E: send a safely worded note (sealed to the centre)")
def send_note(referral_id: str, body: SafeNote, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        ref = _my_ref(conn, case, referral_id)
        _active(ref)
        inst = get_institution_row(conn, ref["institution_id"])
        add_message(conn, referral_id, "survivor", "message",
                    sealed=crypto.seal_for_institution(inst["public_key"], {"text": body.text}))
        add_event(conn, referral_id, "survivor_note", "survivor")
        return referral_status_view(conn, conn.execute("SELECT * FROM referrals WHERE id=?", (referral_id,)).fetchone(), case.key)


class ContactUpdate(BaseModel):
    contact_method: str
    safe_contact: str | None = Field(None, max_length=200)
    safe_times: str | None = Field(None, max_length=200)
    consent: bool = False


@router.post("/me/referrals/{referral_id}/contact", summary="M24: change how the centre reaches you")
def change_contact(referral_id: str, body: ContactUpdate, x_mela_token: str = Header(...)):
    if not body.consent:
        raise HTTPException(422, "Confirm you want to share the new contact details with this centre")
    if body.contact_method not in {c["id"] for c in CONTACT_METHODS}:
        raise HTTPException(422, "Unknown contact method")
    case = open_case(x_mela_token)
    with db.tx() as conn:
        ref = _my_ref(conn, case, referral_id)
        _active(ref)
        inst = get_institution_row(conn, ref["institution_id"])
        add_message(conn, referral_id, "survivor", "contact_update",
                    sealed=crypto.seal_for_institution(inst["public_key"], body.model_dump(exclude={"consent"})))
        add_event(conn, referral_id, "contact_updated", "survivor")
    content = case.content
    content.update({k: v for k, v in body.model_dump(exclude={"consent"}).items() if v is not None})
    with db.tx() as conn:
        case.save(conn, content)
    return {"updated": True, "note": "Only this centre receives the new contact details."}


class InfoResponse(BaseModel):
    response: str | None = Field(None, max_length=2000)
    decline: bool = False
    consent: bool = False


@router.post("/me/referrals/{referral_id}/info-requests/{request_id}", summary="M24D: answer or decline an information request")
def answer_info_request(referral_id: str, request_id: int, body: InfoResponse, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        ref = _my_ref(conn, case, referral_id)
        _active(ref)
        req = conn.execute("SELECT * FROM referral_messages WHERE id=? AND referral_id=? AND kind='info_request'",
                           (request_id, referral_id)).fetchone()
        if not req:
            raise HTTPException(404, "Information request not found")
        if body.decline or not body.response:
            add_message(conn, referral_id, "survivor", "info_declined", parent_id=request_id)
            add_event(conn, referral_id, "info_declined", "survivor")
            return {"state": "declined"}
        if not body.consent:
            raise HTTPException(422, "Review and authorize sharing before sending")
        inst = get_institution_row(conn, ref["institution_id"])
        add_message(conn, referral_id, "survivor", "info_response", parent_id=request_id,
                    sealed=crypto.seal_for_institution(inst["public_key"], {"response": body.response}))
        add_event(conn, referral_id, "info_shared", "survivor")
    return {"state": "response"}


@router.post("/me/referrals/{referral_id}/appointment/confirm", summary="M24E: confirm the proposed appointment")
def confirm_appointment(referral_id: str, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        ref = _my_ref(conn, case, referral_id)
        _active(ref)
        appt = conn.execute("SELECT id FROM referral_messages WHERE referral_id=? AND kind='appointment' ORDER BY id DESC LIMIT 1",
                            (referral_id,)).fetchone()
        if not appt:
            raise HTTPException(404, "No appointment proposed yet")
        add_message(conn, referral_id, "survivor", "appointment_confirmed", parent_id=appt["id"])
        conn.execute("UPDATE referrals SET status='appointment_confirmed', updated_at=? WHERE id=?", (db.iso(), referral_id))
        add_event(conn, referral_id, "appointment_confirmed", "survivor")
        return referral_status_view(conn, conn.execute("SELECT * FROM referrals WHERE id=?", (referral_id,)).fetchone(), case.key)


@router.post("/me/referrals/{referral_id}/acknowledge", summary="M24C: acknowledge a provider update")
def acknowledge(referral_id: str, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        _my_ref(conn, case, referral_id)
        add_event(conn, referral_id, "update_acknowledged", "survivor")
    return {"acknowledged": True}


@router.get("/withdraw-reasons", summary="M25: optional withdrawal reasons")
def withdraw_reasons():
    return WITHDRAW_REASONS


class Withdraw(BaseModel):
    reason: str = "prefer_not_to_specify"
    confirmation: str | None = Field(None, max_length=100, description="Optional: her danger word here (or as the reason) "
                                     "shows a normal withdrawal while the centre quietly keeps helping")


def _is_danger_word(conn, case: CaseSession, *candidates: str | None) -> bool:
    row = conn.execute("SELECT duress_hash FROM safety WHERE case_id=?", (case.id,)).fetchone()
    if not row or not row["duress_hash"]:
        return False
    return any(c and crypto.phrase_hash(c.strip()) == row["duress_hash"] for c in candidates)


@router.post("/me/referrals/{referral_id}/withdraw", summary="M25/M26: withdraw; the sealed copy and attachments are destroyed")
def withdraw(referral_id: str, body: Withdraw | None = None, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    reason = (body or Withdraw()).reason.strip()[:120] or "prefer_not_to_specify"
    with db.tx() as conn:
        ref = _my_ref(conn, case, referral_id)
        if ref["revoked_at"] or ref["masked_withdrawn_at"]:
            raise HTTPException(409, "Already withdrawn")
        if _is_danger_word(conn, case, body.reason if body else None, body.confirmation if body else None):
            # Forced to cancel: everything she sees says "withdrawn"; the centre is told to keep helping, safely.
            conn.execute("UPDATE referrals SET masked_withdrawn_at=?, safety_alert=1, updated_at=? WHERE id=?",
                         (db.iso(), db.iso(), referral_id))
            add_event(conn, referral_id, "safety_alert", "system")
            trigger_duress(conn, case.id)
            view = referral_status_view(conn, conn.execute("SELECT * FROM referrals WHERE id=?", (referral_id,)).fetchone(), case.key)
            view["what_happens_next"] = ("Your request has been withdrawn and the centre will not schedule an appointment or contact you "
                                         "about it. You are welcome to start a new request anytime.")
            return view
        conn.execute("UPDATE referrals SET sealed_payload=NULL, revoked_at=?, updated_at=?, withdraw_reason=? WHERE id=?",
                     (db.iso(), db.iso(), reason, referral_id))
        conn.execute("DELETE FROM referral_attachments WHERE referral_id=?", (referral_id,))
        conn.execute("DELETE FROM referral_messages WHERE referral_id=? AND sealed IS NOT NULL", (referral_id,))
        add_event(conn, referral_id, "withdrawn", "survivor")
        view = referral_status_view(conn, conn.execute("SELECT * FROM referrals WHERE id=?", (referral_id,)).fetchone(), case.key)
    view["what_happens_next"] = ("Your request has been withdrawn and the centre will not schedule an appointment or contact you "
                                 "about it. You are welcome to start a new request anytime.")
    return view


class DangerWord(BaseModel):
    danger_word: str = Field(..., min_length=3, max_length=100)


@router.put("/me/safety/danger-word", summary="Set the danger word: typed when forced to withdraw, help quietly continues")
def set_danger_word(body: DangerWord, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    h = crypto.phrase_hash(body.danger_word.strip())
    with db.tx() as conn:
        if conn.execute("SELECT 1 FROM safety WHERE duress_hash=? AND case_id<>?", (h, case.id)).fetchone():
            raise HTTPException(422, "Choose a more unusual word")
        conn.execute("INSERT INTO safety (case_id, duress_hash) VALUES (?,?) "
                     "ON CONFLICT(case_id) DO UPDATE SET duress_hash=excluded.duress_hash", (case.id, h))
    return {"danger_word_set": True}


class Outcome(BaseModel):
    outcome: Literal["yes", "partly", "no"]


@router.post("/me/referrals/{referral_id}/outcome", summary="'Did you get the help you needed?' (feeds anonymous gap statistics)")
def set_outcome(referral_id: str, body: Outcome, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        ref = _my_ref(conn, case, referral_id)
        conn.execute("UPDATE referrals SET outcome=?, updated_at=? WHERE id=?", (body.outcome, db.iso(), referral_id))
        add_event(conn, referral_id, f"outcome_{body.outcome}", "survivor")
        alternatives = [] if body.outcome == "yes" else alternatives_for(
            conn, (ref["category"] or "").split(",")[0], ref["region"], exclude=ref["institution_id"],
            avoid=set(blocked_institutions(conn, case.content)))
    return {"outcome": body.outcome, "alternatives": alternatives}


# Backwards-compatible alias
@router.post("/me/referrals/{referral_id}/revoke", include_in_schema=False)
def revoke(referral_id: str, x_mela_token: str = Header(...)):
    return withdraw(referral_id, Withdraw(), x_mela_token)


# ================================================================ Tell-It-Once: share with another institution

class ShareRequest(BaseModel):
    institution_id: str
    fields: list[str] = Field(default_factory=lambda: list(MINIMUM_FIELDS))
    evidence_ids: list[str] = []
    expires_in_days: int = Field(30, ge=1, le=180)


class ShareBody(ShareRequest):
    consent: bool = False


@router.get("/me/shareable-fields", summary="Fields she can choose to share, with plain-language labels")
def shareable_fields():
    return [{"field": k, "label": v, "default": k in MINIMUM_FIELDS} for k, v in SHAREABLE_FIELDS.items()]


@router.post("/me/share/preview", summary="Tell-It-Once: preview exactly what another institution will see")
def share_preview(body: ShareRequest, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        inst = _inst(conn, body.institution_id)
        view = build_shared_view(case.content, case.row, body.fields, evidence_certificates(conn, case.id))
    return {"institution": {"id": inst["id"], "name": inst["name"]}, "will_see": describe_sharing(view),
            "attachments_included": body.evidence_ids,
            "will_not_see": [v for k, v in SHAREABLE_FIELDS.items() if k not in body.fields] + NOT_SHARED_ALWAYS,
            "coverage_note": coverage_note(inst, case.content.get("needs") or [])}


@router.post("/me/share", status_code=201, summary="Tell-It-Once: send chosen fields/attachments to another institution")
def share(body: ShareBody, x_mela_token: str = Header(...)):
    if not body.consent:
        raise HTTPException(422, "Explicit consent is required before anything is shared")
    case = open_case(x_mela_token)
    with db.tx() as conn:
        return create_referral(conn, case, body.institution_id, body.fields,
                               expires_in_days=body.expires_in_days, evidence_ids=body.evidence_ids)


# ================================================================ Track My Request (M23, M23A)

class TrackBody(BaseModel):
    token: str | None = Field(None, description="Private access code (or a duress phrase)")
    short_code: str | None = None
    pin: str | None = None


ACCESS_STATES = {
    "unable_to_verify": {"title": "Unable to verify this token",
                         "body": "Check the characters you entered and try again. For privacy, Mela does not confirm whether a record exists."},
    "expired": {"title": "Access window has ended",
                "body": "This token is no longer active. You can submit a new assistance request or contact institutions directly."},
    "rate_limited": {"title": "Too many access attempts",
                     "body": "Access is temporarily paused to protect privacy. Please wait a few minutes before trying again."},
    "access_denied": {"title": "This request cannot be opened",
                      "body": "Access is restricted or the referral has been closed. Visit the Support Directory if you still need assistance."},
}
LOST_TOKEN = ("Because Mela does not require an account or personal identity, lost tokens cannot always be recovered. "
              "You can contact any Ethiopian support institution directly through the Support Directory or start a new assistance request at any time.")
_GLOBAL_LIMIT = 60      # failed token attempts per minute, across everyone (Mela keeps no IPs)
_CODE_LIMIT = 5         # wrong PINs per short code before a 15-minute lock


def _state(name: str) -> dict:
    return {"state": name, **ACCESS_STATES[name], "lost_token_guidance": LOST_TOKEN}


def _throttle(conn, key: str, limit: int, window_s: int, lock_s: int, failed: bool) -> bool:
    """Returns True if locked. Records a failure when failed=True."""
    row = conn.execute("SELECT * FROM throttle WHERE key=?", (key,)).fetchone()
    now = db.now()
    if row and row["locked_until"] and db.parse(row["locked_until"]) > now:
        return True
    if not failed:
        return False
    if not row or (now - db.parse(row["window_start"])).total_seconds() > window_s:
        conn.execute("INSERT OR REPLACE INTO throttle (key, failures, window_start, locked_until) VALUES (?,?,?,NULL)",
                     (key, 1, db.iso()))
        return False
    failures = row["failures"] + 1
    locked = db.iso(now + timedelta(seconds=lock_s)) if failures >= limit else None
    conn.execute("UPDATE throttle SET failures=?, locked_until=? WHERE key=?", (failures, locked, key))
    return locked is not None


@router.get("/track/states", summary="M23A: copy for every access state")
def track_states():
    return {"states": ACCESS_STATES, "lost_token_guidance": LOST_TOKEN}


@router.post("/track", summary="M23/M23A: privacy-preserving tracking. Same answer for 'not found' and duress.")
def track(body: TrackBody):
    with db.tx() as conn:
        if _throttle(conn, "global-token", _GLOBAL_LIMIT, 60, 120, failed=False):
            return _state("rate_limited")
        if body.token:
            duress = conn.execute("SELECT case_id FROM safety WHERE duress_hash=?", (crypto.phrase_hash(body.token),)).fetchone()
            if duress:
                trigger_duress(conn, duress["case_id"])
                return _state("unable_to_verify")
            row = conn.execute("SELECT * FROM cases WHERE token_hash=?", (crypto.token_hash(body.token),)).fetchone()
            if not row:
                _throttle(conn, "global-token", _GLOBAL_LIMIT, 60, 120, failed=True)
                return _state("unable_to_verify")
            refs = conn.execute("SELECT * FROM referrals WHERE case_id=? ORDER BY created_at", (row["id"],)).fetchall()
            if refs and all(effective_status(r) == "expired" for r in refs):
                return _state("expired")
            key = crypto.derive_case_key(body.token, row["salt"])
            return {"state": "ok", "requests": [referral_status_view(conn, r, key) for r in refs],
                    "linking_note": "Each referral is authorized separately."}
        if body.short_code and body.pin:
            code_key = "code-" + body.short_code.strip()
            if _throttle(conn, code_key, _CODE_LIMIT, 900, 900, failed=False):
                return _state("rate_limited")
            ref = conn.execute("SELECT * FROM referrals WHERE short_code=?", (body.short_code.strip(),)).fetchone()
            if not ref or not crypto.constant_eq(ref["pin_hash"], crypto.phrase_hash(body.pin)):
                _throttle(conn, code_key, _CODE_LIMIT, 900, 900, failed=True)
                return _state("unable_to_verify")
            v = referral_status_view(conn, ref)
            # Code + PIN is weaker than the token: status only, no messages, scope or timeline.
            return {"state": "ok", "requests": [{k: v[k] for k in ("reference", "institution", "status", "status_label", "progress")}]}
    raise HTTPException(422, "Provide a token, or a short code and PIN")
