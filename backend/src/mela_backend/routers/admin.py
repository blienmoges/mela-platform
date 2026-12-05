"""Admin console (A00-A03): sign in, partner approvals, public resources.

Admins never see survivor data: there is no admin endpoint for cases, referrals or evidence.
"""

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException
from nacl import pwhash
from pydantic import BaseModel, Field

from .. import crypto, db
from ..config import settings
from ..content import CATEGORIES, RIGHTS_GUIDES
from ..core import new_id

router = APIRouter(prefix="/admin", tags=["Admin console"])
SESSION_HOURS = 8


# ---------------------------------------------------------------- bootstrap

def seed_admin_and_resources() -> None:
    email = os.environ.get("MELA_ADMIN_EMAIL", "admin@mela-support.org").lower()
    password = os.environ.get("MELA_ADMIN_PASSWORD")
    with db.tx() as conn:
        if not conn.execute("SELECT 1 FROM admins WHERE email=?", (email,)).fetchone():
            if not password:
                password = secrets.token_urlsafe(12)
                path = settings.data_dir / "demo_admin.json"
                path.write_text(json.dumps({"email": email, "password": password}, indent=2))
                path.chmod(0o600)
            conn.execute("INSERT INTO admins (email, password_hash, created_at) VALUES (?,?,?)",
                         (email, pwhash.argon2id.str(password.encode()), db.iso()))
        if not conn.execute("SELECT 1 FROM resources").fetchone():
            for g in RIGHTS_GUIDES:
                conn.execute("INSERT INTO resources (id, type, title, description, data, visibility, created_at, updated_at) "
                             "VALUES (?,?,?,?,?,?,?,?)",
                             (g["id"], "guide", g["title"], g["summary"], json.dumps(g), "published", db.iso(), db.iso()))


# ---------------------------------------------------------------- sessions

def _sign(payload: str) -> str:
    return hmac.new(settings.pepper, b"admin-session:" + payload.encode(), hashlib.sha256).hexdigest()


def issue_session(email: str) -> str:
    exp = int(db.now().timestamp()) + SESSION_HOURS * 3600
    payload = base64.urlsafe_b64encode(json.dumps({"e": email, "x": exp}).encode()).decode()
    return f"{payload}.{_sign(payload)}"


def admin_auth(authorization: str = Header(..., description="Bearer <session token from /admin/login>")) -> str:
    try:
        token = authorization.removeprefix("Bearer ").strip()
        payload, sig = token.rsplit(".", 1)
        if not hmac.compare_digest(sig, _sign(payload)):
            raise ValueError
        data = json.loads(base64.urlsafe_b64decode(payload))
        if data["x"] < db.now().timestamp():
            raise ValueError
        return data["e"]
    except Exception:
        raise HTTPException(401, "Sign in required") from None


class Login(BaseModel):
    email: str
    password: str


@router.post("/login", summary="A00: sign in to the admin console")
def login(body: Login):
    with db.tx() as conn:
        row = conn.execute("SELECT password_hash FROM admins WHERE email=?", (body.email.lower(),)).fetchone()
    try:
        ok = bool(row) and pwhash.verify(row["password_hash"], body.password.encode())
    except Exception:
        ok = False
    if not ok:
        raise HTTPException(401, "Email or password is incorrect")
    return {"session_token": issue_session(body.email.lower()), "expires_in_hours": SESSION_HOURS}


# ---------------------------------------------------------------- partner approvals (A01, A02)

def _application_view(row) -> dict:
    d = json.loads(row["data"])
    return {"application_id": row["id"], "status": row["status"], "submitted_at": row["created_at"],
            "internal_note": d.pop("_internal_note", None), "institution_id": d.pop("_institution_id", None), **d}


@router.get("/partners", summary="A01: supporting organizations with counts")
def partners(status: Literal["all", "pending", "approved", "declined", "on_hold"] = "all", q: str | None = None,
             _: str = Depends(admin_auth)):
    with db.tx() as conn:
        apps = [_application_view(r) for r in conn.execute("SELECT * FROM partner_applications ORDER BY created_at DESC")]
        insts = [json.loads(r["data"]) for r in conn.execute("SELECT data FROM institutions")]
    approved_ids = {a["institution_id"] for a in apps if a["institution_id"]}
    listed = [{"application_id": None, "status": "approved", "organization_name": i["name"],
               "primary_category": i["categories"][0], "city_region": i["coverage"], "institution_id": i["id"],
               "submitted_at": None, "source": "seeded public directory"} for i in insts if i["id"] not in approved_ids]
    rows = [{**a, "status": "pending" if a["status"] == "pending_verification" else a["status"]} for a in apps] + listed
    counts = {s: sum(1 for r in rows if r["status"] == s) for s in ("pending", "approved", "declined", "on_hold")}
    if status != "all":
        rows = [r for r in rows if r["status"] == status]
    if q:
        rows = [r for r in rows if q.lower() in r["organization_name"].lower()]
    return {"counts": {"pending_approval": counts["pending"], "approved_partners": counts["approved"],
                       "declined_or_on_hold": counts["declined"] + counts["on_hold"], "all": sum(counts.values())},
            "items": rows}


@router.get("/partners/{application_id}", summary="A02: application detail")
def partner_detail(application_id: str, _: str = Depends(admin_auth)):
    with db.tx() as conn:
        row = conn.execute("SELECT * FROM partner_applications WHERE id=?", (application_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Application not found")
    return _application_view(row)


class Decision(BaseModel):
    internal_note: str | None = Field(None, max_length=500)


def _slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:40] or new_id("org")


@router.post("/partners/{application_id}/approve", summary="Approve: publishes the organization to the Support Directory")
def approve(application_id: str, body: Decision, _: str = Depends(admin_auth)):
    with db.tx() as conn:
        row = conn.execute("SELECT * FROM partner_applications WHERE id=?", (application_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Application not found")
        if row["status"] == "approved":
            raise HTTPException(409, "Already approved")
        app = json.loads(row["data"])
        inst_id = _slug(app["organization_name"])
        if conn.execute("SELECT 1 FROM institutions WHERE id=?", (inst_id,)).fetchone():
            inst_id = f"{inst_id}-{secrets.token_hex(2)}"
        cat = app["primary_category"]
        label = next((c["label"] for c in CATEGORIES if c["id"] == cat), cat)
        record = {
            "id": inst_id, "name": app["organization_name"], "badge": label, "categories": [cat],
            "org_type": "Verified partner organization", "summary": app["services_description"][:200],
            "description": app["services_description"], "role": app["services_description"],
            "services": [s.strip() for s in re.split(r"[.;\n]", app["services_description"]) if s.strip()][:5],
            "coverage": app["city_region"],
            "regions": [app.get("region") or app["city_region"].split("(")[0].strip()],
            "cities": [app["city_region"].split("(")[0].strip()], "languages": app.get("languages", []),
            "listing": "public_directory", "remote": False, "accessibility_documented": False, "related": [],
            "source": "Verified partner application",
            "verification": "Verified by Mela admin",
            "contact": {"public_office_address": app["city_region"], "telephone_hotline": app["contact_phone"],
                        "website_email": app["official_email"], "operating_hours": "See services description",
                        "eligibility_cost": "Not yet confirmed", "accessibility": "Details not yet confirmed"},
            "referral_api_connected": True,
        }
        pub, priv = crypto.new_keypair()
        secret = crypto.new_api_secret()
        conn.execute("INSERT INTO institutions (id, data, public_key, api_secret_hash, capacity_status) VALUES (?,?,?,?,?)",
                     (inst_id, json.dumps(record), pub, crypto.secret_hash(secret), "unknown"))
        app["_internal_note"], app["_institution_id"] = body.internal_note, inst_id
        conn.execute("UPDATE partner_applications SET status='approved', data=? WHERE id=?", (json.dumps(app), application_id))
    keyfile = settings.demo_keys_dir / f"{inst_id}.json"
    keyfile.write_text(json.dumps({"institution_id": inst_id, "api_secret": secret, "private_key": priv}, indent=2))
    keyfile.chmod(0o600)
    return {"approved": True, "institution_id": inst_id,
            "onboarding": {"api_secret": secret, "private_key": priv,
                           "note": "Shown once. In production the partner generates its own keypair and only uploads the public key."}}


@router.post("/partners/{application_id}/decline", summary="Decline an application")
def decline(application_id: str, body: Decision, _: str = Depends(admin_auth)):
    return _set_status(application_id, "declined", body.internal_note)


@router.post("/partners/{application_id}/hold", summary="Put an application on hold")
def hold(application_id: str, body: Decision, _: str = Depends(admin_auth)):
    return _set_status(application_id, "on_hold", body.internal_note)


def _set_status(application_id: str, status: str, note: str | None) -> dict:
    with db.tx() as conn:
        row = conn.execute("SELECT * FROM partner_applications WHERE id=?", (application_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Application not found")
        app = json.loads(row["data"])
        app["_internal_note"] = note
        conn.execute("UPDATE partner_applications SET status=?, data=? WHERE id=?", (status, json.dumps(app), application_id))
    return {"application_id": application_id, "status": status}


# ---------------------------------------------------------------- resources (A03)

@router.get("/resources", summary="A03: all resources, including hidden")
def all_resources(_: str = Depends(admin_auth)):
    with db.tx() as conn:
        return [dict(r) | {"data": json.loads(r["data"]) if r["data"] else None}
                for r in conn.execute("SELECT * FROM resources ORDER BY created_at")]


class NewResource(BaseModel):
    title: str = Field(..., max_length=150)
    type: Literal["hotline", "guide", "service", "digital_safety"]
    description: str = Field(..., max_length=500)
    body: list[str] = []
    phone: str | None = Field(None, max_length=40, description="For hotlines. Publish only verified numbers.")


@router.post("/resources", status_code=201, summary="Publish a new resource")
def add_resource(body: NewResource, _: str = Depends(admin_auth)):
    rid = _slug(body.title)
    with db.tx() as conn:
        if conn.execute("SELECT 1 FROM resources WHERE id=?", (rid,)).fetchone():
            rid = f"{rid}-{secrets.token_hex(2)}"
        data = {"id": rid, "title": body.title, "summary": body.description, "body": body.body,
                "category": body.type, "phone": body.phone}
        conn.execute("INSERT INTO resources (id, type, title, description, data, visibility, created_at, updated_at) "
                     "VALUES (?,?,?,?,?,?,?,?)",
                     (rid, body.type, body.title, body.description, json.dumps(data), "published", db.iso(), db.iso()))
    return {"id": rid, "visibility": "published"}


class Visibility(BaseModel):
    visibility: Literal["published", "hidden"]


@router.patch("/resources/{resource_id}", summary="Hide or publish a resource")
def set_visibility(resource_id: str, body: Visibility, _: str = Depends(admin_auth)):
    with db.tx() as conn:
        cur = conn.execute("UPDATE resources SET visibility=?, updated_at=? WHERE id=?", (body.visibility, db.iso(), resource_id))
    if not cur.rowcount:
        raise HTTPException(404, "Resource not found")
    return {"id": resource_id, "visibility": body.visibility}
