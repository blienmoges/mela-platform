"""Business logic shared by the HTTP API, USSD and the background scheduler."""

import json
import logging
import uuid
from datetime import timedelta

from fastapi import HTTPException

from . import crypto, db
from .config import settings
from .content import INSTITUTIONS, MINIMUM_FIELDS, SHAREABLE_FIELDS

log = logging.getLogger("mela")

# Matches the "Request Progress" steps in Track My Request (M24).
REFERRAL_STATUSES = ["sent", "accepted", "appointment_being_arranged", "appointment_confirmed", "follow_up", "closed", "declined"]
STATUS_LABELS = {
    "sent": "Request sent",
    "accepted": "Accepted by the centre",
    "appointment_being_arranged": "Appointment being arranged",
    "appointment_confirmed": "Appointment confirmed",
    "follow_up": "Follow-up and next services",
    "closed": "Closed",
    "declined": "The centre could not take this request. You can choose another centre.",
    "withdrawn": "Request withdrawn",
    "expired": "Access window has ended",
}
PROGRESS_STEPS = [
    ("sent", "Request sent", "Your request was safely sent to your chosen support centre."),
    ("accepted", "Accepted by the centre", "A coordinator at the centre has reviewed and accepted your request."),
    ("appointment_being_arranged", "Appointment being arranged",
     "The centre is preparing a private time and will reach out using your chosen contact method."),
    ("follow_up", "Follow-up and next services", "Ongoing care, counselling, or additional support arranged with you after your visit."),
]
_STEP_INDEX = {"sent": 0, "accepted": 1, "appointment_being_arranged": 2, "appointment_confirmed": 2, "follow_up": 3, "closed": 4}


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:16]}"


# ---------------------------------------------------------------- institutions

def seed_institutions() -> None:
    """Create institutions with fresh keypairs. Private keys go to the demo keys folder only:
    in production each institution generates its own keypair on its own device."""
    settings.demo_keys_dir.mkdir(parents=True, exist_ok=True)
    with db.tx() as conn:
        for inst in INSTITUTIONS:
            row = conn.execute("SELECT id FROM institutions WHERE id=?", (inst["id"],)).fetchone()
            if row:
                conn.execute("UPDATE institutions SET data=? WHERE id=?", (json.dumps(inst), inst["id"]))
                continue
            pub, priv = crypto.new_keypair()
            api_secret = crypto.new_api_secret()
            conn.execute(
                "INSERT INTO institutions (id, data, public_key, api_secret_hash, capacity_status) VALUES (?,?,?,?,?)",
                (inst["id"], json.dumps(inst), pub, crypto.secret_hash(api_secret), "unknown"),
            )
            keyfile = settings.demo_keys_dir / f"{inst['id']}.json"
            keyfile.write_text(json.dumps({"institution_id": inst["id"], "api_secret": api_secret, "private_key": priv}, indent=2))
            keyfile.chmod(0o600)


def institution_public(row) -> dict:
    data = json.loads(row["data"])
    data["capacity"] = {
        "status": row["capacity_status"],
        "note": row["capacity_note"],
        "updated_at": row["capacity_updated_at"],
    }
    return data


def get_institution_row(conn, inst_id: str):
    row = conn.execute("SELECT * FROM institutions WHERE id=?", (inst_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Institution not found")
    return row


# ---------------------------------------------------------------- cases

def create_case(kind: str, content: dict, *, category: str | None, region: str | None,
                language: str | None, risk_level: str | None = None, channel: str = "web") -> tuple[str, str]:
    """Returns (case_id, access_token). The token is shown to the survivor once and never stored."""
    token = crypto.new_access_token()
    salt = crypto.new_salt()
    key = crypto.derive_case_key(token, salt)
    case_id = new_id("case")
    content = {**content, "evidence": content.get("evidence", [])}
    with db.tx() as conn:
        conn.execute(
            """INSERT INTO cases (id, kind, token_hash, salt, content, category, region, language,
                   risk_level, channel, created_day, last_active_at, retain_until)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (case_id, kind, crypto.token_hash(token), salt, crypto.encrypt_json(key, content),
             category, region, language, risk_level, channel, db.now().date().isoformat(),
             db.iso(), db.in_days(settings.retention_days)),
        )
    return case_id, token


class CaseSession:
    """A survivor's case, unlocked with her token for the duration of one request."""

    def __init__(self, row, key: bytes):
        self.row = row
        self.id = row["id"]
        self.key = key

    @property
    def content(self) -> dict:
        return crypto.decrypt_json(self.key, self.row["content"])

    def save(self, conn, content: dict) -> None:
        conn.execute(
            "UPDATE cases SET content=?, last_active_at=?, retain_until=? WHERE id=?",
            (crypto.encrypt_json(self.key, content), db.iso(), db.in_days(settings.retention_days), self.id),
        )


def open_case(token: str) -> CaseSession:
    if not token:
        raise HTTPException(401, "Access token required")
    with db.tx() as conn:
        row = conn.execute("SELECT * FROM cases WHERE token_hash=?", (crypto.token_hash(token),)).fetchone()
        if not row:
            raise HTTPException(404, "No record found for this token")
        conn.execute("UPDATE cases SET last_active_at=? WHERE id=?", (db.iso(), row["id"]))
    return CaseSession(row, crypto.derive_case_key(token, row["salt"]))


def erase_case(case_id: str) -> None:
    with db.tx() as conn:
        ev = conn.execute("SELECT id FROM evidence WHERE case_id=?", (case_id,)).fetchall()
        conn.execute("DELETE FROM cases WHERE id=?", (case_id,))
    for e in ev:
        (settings.evidence_dir / f"{e['id']}.bin").unlink(missing_ok=True)


# ---------------------------------------------------------------- referrals (Tell-It-Once Pass)

def build_shared_view(case_content: dict, case_row, fields: list[str], evidence_certs: list[dict] | None = None) -> dict:
    """Exactly what the institution will see. Used for the consent preview AND the sealed payload,
    so the survivor always sees the same thing the institution gets."""
    unknown = [f for f in fields if f not in SHAREABLE_FIELDS]
    if unknown:
        raise HTTPException(422, f"Unknown fields: {', '.join(unknown)}")
    view: dict = {}
    for f in fields:
        if f == "category":
            view[f] = case_row["category"]
        elif f == "region":
            view[f] = case_row["region"]
        elif f == "preferred_language":
            view[f] = case_content.get("preferred_language") or case_row["language"]
        elif f == "risk_level":
            view[f] = case_row["risk_level"]
        elif f == "evidence_certificates":
            view[f] = evidence_certs or []
        else:
            view[f] = case_content.get(f)
    return view


def describe_sharing(view: dict) -> list[dict]:
    out = []
    for k, v in view.items():
        empty = v in (None, "", [], {})
        out.append({
            "field": k,
            "label": SHAREABLE_FIELDS[k],
            "value": "Not provided, nothing shared" if empty else v,
            "shared": not empty,
        })
    return out


def coverage_note(inst: dict, needs: list[str]) -> str | None:
    """M41: warn when the chosen institution does not cover every requested need."""
    missing = [n for n in needs if n and n not in inst["categories"] and n != "not_sure"]
    if not missing:
        return None
    return (f"{inst['name']} covers {', '.join(inst['categories'])}. Your additional requested need "
            f"({', '.join(missing)}) is not covered by this referral. You can request it separately from another institution.")


def new_reference(conn, kind: str) -> str:
    prefix = "REF" if kind == "report" else "REQ"
    year = db.now().year
    for _ in range(20):
        ref = f"{prefix}-{year}-{crypto.new_short_code()[:4]}"
        if not conn.execute("SELECT 1 FROM referrals WHERE reference=?", (ref,)).fetchone():
            return ref
    return f"{prefix}-{year}-{crypto.new_short_code()}"


# ---------------------------------------------------------------- never route to the abuser's own institution

# Who hurt her -> institutions that must never receive her referral, whatever she later clicks.
PERPETRATOR_RELATIONSHIPS = [
    {"id": "partner", "label": "Husband, partner or ex-partner"},
    {"id": "family", "label": "Family member"},
    {"id": "workplace", "label": "Someone at work (boss or co-worker)"},
    {"id": "school", "label": "Someone at school (teacher or student)"},
    {"id": "police_official", "label": "Police officer, soldier or government official"},
    {"id": "online", "label": "Someone online"},
    {"id": "stranger", "label": "A stranger"},
    {"id": "prefer_not_to_say", "label": "Prefer not to say"},
]


def blocked_institutions(conn, content: dict) -> dict[str, str]:
    """Institutions this survivor's referral may never go to, with the reason she will be shown."""
    blocked = {i: "you told Mela the person who hurt you is connected to this institution"
               for i in content.get("avoid_institutions") or []}
    if content.get("perpetrator_relationship") == "police_official":
        for r in conn.execute("SELECT id, data FROM institutions").fetchall():
            if json.loads(r["data"]).get("listing") == "optional_contact":  # police units
                blocked.setdefault(r["id"], "you told Mela the person who hurt you is police or an official")
    return blocked


def create_referral(conn, case: CaseSession, institution_id: str, fields: list[str], *,
                    expires_in_days: int = 30, payload: dict | None = None, actor: str = "survivor",
                    evidence_ids: list[str] | None = None) -> dict:
    inst = get_institution_row(conn, institution_id)
    inst_data = json.loads(inst["data"])
    reason = blocked_institutions(conn, case.content).get(institution_id)
    if reason:
        raise HTTPException(422, f"For your safety, Mela will not send this to {inst_data['name']}: {reason}. "
                                 "Please choose another institution.")
    content = case.content
    if payload is None:
        payload = build_shared_view(content, case.row, fields, evidence_certificates(conn, case.id))
    ref_id = new_id("ref")
    reference = new_reference(conn, case.row["kind"])
    attachments, attachment_rows = [], []
    for ev_id in evidence_ids or []:
        ev = conn.execute("SELECT * FROM evidence WHERE id=? AND case_id=?", (ev_id, case.id)).fetchone()
        if not ev:
            raise HTTPException(422, f"Unknown attachment {ev_id}")
        meta = crypto.decrypt_json(case.key, ev["meta"])
        raw = crypto.decrypt_bytes(case.key, (settings.evidence_dir / f"{ev_id}.bin").read_bytes())
        sealed_file = crypto.seal_bytes_for_institution(inst["public_key"], raw)
        attachment_rows.append((ref_id, ev_id, sealed_file,
                                crypto.seal_for_institution(inst["public_key"], {**meta, "sha256": ev["sha256"]}),
                                crypto.encrypt_json(case.key, meta)))
        attachments.append({"evidence_id": ev_id, "filename": meta.get("filename"), "mime": meta.get("mime")})
    payload = {**payload, "reference": reference,
               "attachments": [{"evidence_id": a["evidence_id"], "mime": a["mime"]} for a in attachments],
               "_meta": {"referral_created": db.iso(), "via": "Mela", "consent": "explicit, institution-specific, survivor-scoped"}}
    sealed = crypto.seal_for_institution(inst["public_key"], payload)
    pin = crypto.new_pin()
    for _ in range(5):
        code = crypto.new_short_code()
        if not conn.execute("SELECT 1 FROM referrals WHERE short_code=?", (code,)).fetchone():
            break
    needs = content.get("needs") or ([case.row["category"]] if case.row["category"] else [])
    conn.execute(
        """INSERT INTO referrals (id, case_id, institution_id, reference, short_code, pin_hash, shared_fields, sealed_payload,
               status, category, region, created_at, updated_at, expires_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (ref_id, case.id, institution_id, reference, code, crypto.phrase_hash(pin), json.dumps(fields), sealed, "sent",
         ",".join(needs) or None, case.row["region"], db.iso(), db.iso(), db.in_days(expires_in_days)),
    )
    conn.executemany("INSERT INTO referral_attachments (referral_id, evidence_id, sealed_file, sealed_meta, label) "
                     "VALUES (?,?,?,?,?)", attachment_rows)
    add_event(conn, ref_id, "sent", actor)
    return {"referral_id": ref_id, "reference": reference, "short_code": code, "pin": pin,
            "institution_id": institution_id, "institution_name": inst_data["name"], "shared_fields": fields,
            "attachments": attachments, "requested_assistance": needs, "status": "sent",
            "status_label": STATUS_LABELS["sent"], "expires_at": db.in_days(expires_in_days),
            "coverage_note": coverage_note(inst_data, needs)}


def add_event(conn, referral_id: str, event: str, actor: str) -> None:
    conn.execute("INSERT INTO referral_events (referral_id, event, actor, at) VALUES (?,?,?,?)",
                 (referral_id, event, actor, db.iso()))


def add_message(conn, referral_id: str, sender: str, kind: str, *, text: str | None = None,
                data: dict | None = None, sealed: bytes | None = None, parent_id: int | None = None) -> int:
    cur = conn.execute(
        """INSERT INTO referral_messages (referral_id, sender, kind, text, data, sealed, parent_id, created_at)
           VALUES (?,?,?,?,?,?,?,?)""",
        (referral_id, sender, kind, text, json.dumps(data) if data else None, sealed, parent_id, db.iso()))
    return cur.lastrowid


def effective_status(ref) -> str:
    if ref["revoked_at"]:
        return "withdrawn"
    if ref["status"] not in ("closed", "declined") and db.parse(ref["expires_at"]) < db.now():
        return "expired"
    return ref["status"]


def referral_status_view(conn, ref, case_key: bytes | None = None) -> dict:
    events = conn.execute("SELECT event, actor, at FROM referral_events WHERE referral_id=? ORDER BY id",
                          (ref["id"],)).fetchall()
    inst = json.loads(get_institution_row(conn, ref["institution_id"])["data"])
    status = effective_status(ref)
    # Danger word used to "withdraw": she (and anyone watching) sees a withdrawn request; the centre keeps helping.
    masked = bool(case_key) and bool(ref["masked_withdrawn_at"])
    if masked:
        status = "withdrawn"
        events = [e for e in events if e["at"] <= ref["masked_withdrawn_at"] and e["event"] != "safety_alert"]
        events.append({"event": "withdrawn", "actor": "survivor", "at": ref["masked_withdrawn_at"]})
    at_by_event: dict[str, str] = {}
    for e in events:
        at_by_event.setdefault(e["event"], e["at"])
    current = _STEP_INDEX.get(ref["status"], 0)
    progress = []
    for i, (key, title, desc) in enumerate(PROGRESS_STEPS):
        state = "done" if i < current or (i == current and ref["status"] == "closed") else ("current" if i == current else "upcoming")
        progress.append({"step": key, "title": title, "description": desc, "state": state, "at": at_by_event.get(key)})
    msgs = [] if masked else conn.execute("SELECT * FROM referral_messages WHERE referral_id=? ORDER BY id DESC", (ref["id"],)).fetchall()
    messages, info_requests, appointment = [], [], None
    for m in msgs:
        data = json.loads(m["data"]) if m["data"] else {}
        if m["kind"] == "message" and m["sender"] == "institution":
            messages.append({"id": m["id"], "from": "Support Coordinator", "text": m["text"], "at": m["created_at"]})
        elif m["kind"] == "message" and m["sender"] == "survivor":
            messages.append({"id": m["id"], "from": "You", "text": "Safe note sent (only the centre can read it)", "at": m["created_at"]})
        elif m["kind"] == "info_request":
            answered = conn.execute("SELECT kind FROM referral_messages WHERE parent_id=? ORDER BY id DESC LIMIT 1", (m["id"],)).fetchone()
            info_requests.append({"id": m["id"], **data, "at": m["created_at"],
                                  "state": answered["kind"].replace("info_", "") if answered else "pending"})
        elif m["kind"] == "appointment" and appointment is None:
            confirmed = conn.execute("SELECT 1 FROM referral_messages WHERE parent_id=? AND kind='appointment_confirmed'", (m["id"],)).fetchone()
            appointment = {"id": m["id"], **data, "at": m["created_at"], "confirmed": bool(confirmed)}
    atts = conn.execute("SELECT evidence_id, label FROM referral_attachments WHERE referral_id=?", (ref["id"],)).fetchall()
    attachments = []
    for a in atts:
        item = {"evidence_id": a["evidence_id"]}
        if case_key:
            meta = crypto.decrypt_json(case_key, a["label"])
            item.update({"filename": meta.get("filename"), "mime": meta.get("mime")})
        attachments.append(item)
    view = {
        "referral_id": ref["id"],
        "reference": ref["reference"],
        "short_code": ref["short_code"],
        "institution": {"id": inst["id"], "name": inst["name"], "badge": inst["badge"], "coverage": inst["coverage"]},
        "requested_assistance": (ref["category"] or "").split(",") if ref["category"] else [],
        "status": status,
        "status_label": STATUS_LABELS.get(status, status),
        "progress": progress,
        "overdue": bool(ref["overdue"]),
        "authorized_scope": {
            "fields": [{"field": f, "label": SHAREABLE_FIELDS.get(f, f)} for f in json.loads(ref["shared_fields"])],
            "attachments": attachments,
            "consent_date": ref["created_at"],
        },
        "messages": messages,
        "info_requests": info_requests,
        "appointment": appointment,
        "withdraw_reason": ref["withdraw_reason"],
        "outcome": ref["outcome"],
        "created_at": ref["created_at"],
        "updated_at": ref["updated_at"],
        "expires_at": ref["expires_at"],
        # Access transparency: she sees every time the institution opened her information.
        "timeline": [{"event": e["event"], "actor": e["actor"], "at": e["at"]} for e in events],
    }
    if ref["overdue"] and status == "sent":
        view["next_step"] = "This centre has not responded in time. You can send the same request to another one without retelling your story."
        view["alternatives"] = alternatives_for(conn, (ref["category"] or "").split(",")[0], ref["region"], exclude=ref["institution_id"])
    if masked:
        view.pop("alternatives", None)
        view.pop("next_step", None)
    return view


def alternatives_for(conn, category: str | None, region: str | None, exclude: str | None = None, limit: int = 3,
                     include_optional_contacts: bool = False, avoid: set[str] | None = None) -> list[dict]:
    """Suggest institutions. Police units ('optional_contact') are never suggested unless she asks:
    Mela never steers a survivor toward law enforcement."""
    rows = conn.execute("SELECT * FROM institutions").fetchall()
    scored = []
    for r in rows:
        d = institution_public(r)
        if d["id"] == exclude or d["id"] in (avoid or ()):
            continue
        if d["listing"] == "optional_contact" and not include_optional_contacts:
            continue
        score = 0
        if category and category in d["categories"]:
            score += 2
        if region and region in d["regions"]:
            score += 1
        if d["capacity"]["status"] == "available":
            score += 1
        if d["capacity"]["status"] == "full":
            score -= 2
        if score > 0:
            scored.append((score, d))
    scored.sort(key=lambda x: -x[0])
    return [{"id": d["id"], "name": d["name"], "badge": d["badge"], "capacity": d["capacity"]["status"]} for _, d in scored[:limit]]


def open_as_institution_safe(private_b64: str, blob: bytes) -> dict:
    try:
        return crypto.open_as_institution(private_b64, blob)
    except Exception:
        raise HTTPException(403, "This key cannot open the referral") from None


# ---------------------------------------------------------------- evidence ledger

GENESIS = "0" * 64


def ledger_append(conn, evidence_sha256: str) -> tuple[int, str, str]:
    last = conn.execute("SELECT entry_hash FROM ledger ORDER BY seq DESC LIMIT 1").fetchone()
    prev = last["entry_hash"] if last else GENESIS
    at = db.iso()
    entry = crypto.sha256_hex(f"{prev}|{evidence_sha256}|{at}".encode())
    cur = conn.execute("INSERT INTO ledger (evidence_sha256, recorded_at, prev_hash, entry_hash) VALUES (?,?,?,?)",
                       (evidence_sha256, at, prev, entry))
    return cur.lastrowid, at, entry


def ledger_verify(conn) -> dict:
    prev = GENESIS
    count = 0
    for row in conn.execute("SELECT * FROM ledger ORDER BY seq"):
        expected = crypto.sha256_hex(f"{prev}|{row['evidence_sha256']}|{row['recorded_at']}".encode())
        if row["prev_hash"] != prev or row["entry_hash"] != expected:
            return {"valid": False, "broken_at_seq": row["seq"], "entries_checked": count}
        prev = row["entry_hash"]
        count += 1
    return {"valid": True, "entries": count, "head": prev}


def evidence_certificates(conn, case_id: str) -> list[dict]:
    rows = conn.execute(
        """SELECT e.id, e.sha256, e.size_bytes, l.seq, l.recorded_at, l.entry_hash, l.prev_hash
           FROM evidence e JOIN ledger l ON l.seq = e.ledger_seq WHERE e.case_id=? ORDER BY l.seq""",
        (case_id,)).fetchall()
    return [{"evidence_id": r["id"], "sha256": r["sha256"], "size_bytes": r["size_bytes"],
             "ledger_seq": r["seq"], "recorded_at": r["recorded_at"], "entry_hash": r["entry_hash"],
             "prev_hash": r["prev_hash"]} for r in rows]


# ---------------------------------------------------------------- notifications

def mask_phone(phone: str) -> str:
    digits = "".join(c for c in phone if c.isdigit() or c == "+")
    return digits[:5] + "****" + digits[-2:] if len(digits) > 7 else "****"


def send_sms(phone: str, body: str, conn=None) -> None:
    """Sends through Africa's Talking when configured; always records to the outbox (masked).
    Pass `conn` when already inside a transaction."""
    row = ("sms", mask_phone(phone), body, db.iso())
    sql = "INSERT INTO outbox (channel, recipient_hint, body, created_at) VALUES (?,?,?,?)"
    if conn is not None:
        conn.execute(sql, row)
    else:
        with db.tx() as c:
            c.execute(sql, row)
    if settings.sms_provider == "africastalking" and settings.at_api_key:
        import httpx
        base = "https://api.sandbox.africastalking.com" if settings.at_username == "sandbox" else "https://api.africastalking.com"
        try:
            httpx.post(f"{base}/version1/messaging",
                       headers={"apiKey": settings.at_api_key, "Accept": "application/json"},
                       data={"username": settings.at_username, "to": phone, "message": body}, timeout=10)
        except httpx.HTTPError:
            log.warning("SMS provider unreachable; message kept in outbox")


# ---------------------------------------------------------------- safety: duress + check-in timer

def trigger_duress(conn, case_id: str) -> None:
    row = conn.execute("SELECT * FROM safety WHERE case_id=?", (case_id,)).fetchone()
    if row and row["trusted_contact"]:
        phone = crypto.server_decrypt(row["trusted_contact"])
        msg = row["coded_message"] or "Hi, can you bring the buna tomorrow?"
        send_sms(phone, msg, conn)


def release_pending(conn, safety_row) -> str | None:
    """She missed a check-in: release the referral she prepared in advance."""
    if not safety_row["pending_release"] or not safety_row["pending_release_institution"]:
        return None
    case_row = conn.execute("SELECT * FROM cases WHERE id=?", (safety_row["case_id"],)).fetchone()
    if not case_row:
        return None
    inst = get_institution_row(conn, safety_row["pending_release_institution"])
    ref_id = new_id("ref")
    pin = crypto.new_pin()
    code = crypto.new_short_code()
    conn.execute(
        """INSERT INTO referrals (id, case_id, institution_id, reference, short_code, pin_hash, shared_fields, sealed_payload,
               status, category, region, created_at, updated_at, expires_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (ref_id, case_row["id"], inst["id"], new_reference(conn, case_row["kind"]), code, crypto.phrase_hash(pin),
         safety_row["pending_release_fields"] or json.dumps(MINIMUM_FIELDS),
         safety_row["pending_release"], "sent", case_row["category"], case_row["region"],
         db.iso(), db.iso(), db.in_days(30)),
    )
    add_event(conn, ref_id, "sent_after_missed_checkin", "system")
    conn.execute("UPDATE safety SET pending_release=NULL, checkin_due_at=NULL WHERE case_id=?", (case_row["id"],))
    trigger_duress(conn, case_row["id"])
    return ref_id


def run_scheduled_jobs() -> dict:
    """Called periodically: overdue referrals, missed check-ins, retention purge."""
    stats = {"overdue": 0, "released": 0, "purged": 0}
    cutoff = db.iso(db.now() - timedelta(minutes=settings.referral_sla_minutes))
    with db.tx() as conn:
        cur = conn.execute(
            "UPDATE referrals SET overdue=1 WHERE status='sent' AND overdue=0 AND revoked_at IS NULL AND created_at < ?",
            (cutoff,))
        stats["overdue"] = cur.rowcount
        due = conn.execute("SELECT * FROM safety WHERE checkin_due_at IS NOT NULL AND checkin_due_at < ?",
                           (db.iso(),)).fetchall()
        for s in due:
            if release_pending(conn, s):
                stats["released"] += 1
            else:
                conn.execute("UPDATE safety SET checkin_due_at=NULL WHERE case_id=?", (s["case_id"],))
                trigger_duress(conn, s["case_id"])
        expired = conn.execute("SELECT id FROM cases WHERE retain_until < ?", (db.iso(),)).fetchall()
    for e in expired:
        erase_case(e["id"])
        stats["purged"] += 1
    return stats

