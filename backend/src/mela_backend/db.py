"""SQLite storage. One file, no server, swappable for Postgres later.

Only coarse, non-identifying metadata (category, region, language, status) is stored in clear,
so referral tracking and anonymised insights work. Everything a survivor writes is encrypted.
"""

import json
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone

from .config import settings

SCHEMA = """
CREATE TABLE IF NOT EXISTS institutions (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,               -- public directory record (JSON)
    public_key TEXT NOT NULL,         -- X25519, base64
    api_secret_hash TEXT NOT NULL,
    sms_phone_hash TEXT,              -- staff phone allowed to send SMS capacity updates
    capacity_status TEXT NOT NULL DEFAULT 'unknown',
    capacity_note TEXT,
    capacity_updated_at TEXT
);

CREATE TABLE IF NOT EXISTS cases (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,               -- 'assistance' | 'report'
    token_hash TEXT NOT NULL UNIQUE,
    salt BLOB NOT NULL,
    content BLOB NOT NULL,            -- encrypted with the survivor-derived key
    category TEXT,
    region TEXT,
    language TEXT,
    risk_level TEXT,
    channel TEXT NOT NULL DEFAULT 'web',
    created_day TEXT NOT NULL,        -- day precision only, to limit correlation
    last_active_at TEXT NOT NULL,
    retain_until TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS referrals (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    institution_id TEXT NOT NULL REFERENCES institutions(id),
    reference TEXT UNIQUE,            -- human reference shown to her, e.g. REF-2026-8419
    short_code TEXT NOT NULL UNIQUE,
    pin_hash TEXT NOT NULL,
    shared_fields TEXT NOT NULL,      -- JSON list of field names she consented to share
    sealed_payload BLOB,              -- sealed to institution public key; NULL after revoke
    status TEXT NOT NULL,
    category TEXT,
    region TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    acknowledged_at TEXT,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    overdue INTEGER NOT NULL DEFAULT 0,
    withdraw_reason TEXT,
    message_for_survivor TEXT         -- short, non-identifying note from the provider (e.g. 'We will call at your safe time')
);

-- Two-way, safely worded messages between centre and survivor (M24, M24C-E).
-- Centre -> survivor: plain, policy says safely worded, non-identifying.
-- Survivor -> centre: sealed to the centre's public key.
CREATE TABLE IF NOT EXISTS referral_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    referral_id TEXT NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
    sender TEXT NOT NULL,             -- 'institution' | 'survivor'
    kind TEXT NOT NULL,               -- message | info_request | info_response | info_declined | appointment
                                      -- | appointment_confirmed | contact_update
    text TEXT,
    data TEXT,
    sealed BLOB,
    parent_id INTEGER,
    created_at TEXT NOT NULL
);

-- Attachments she chose to include in one referral, sealed to that institution only.
CREATE TABLE IF NOT EXISTS referral_attachments (
    referral_id TEXT NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
    evidence_id TEXT NOT NULL,
    sealed_file BLOB NOT NULL,
    sealed_meta BLOB NOT NULL,
    label BLOB NOT NULL,              -- filename/mime encrypted with her key, for her scope view
    PRIMARY KEY (referral_id, evidence_id)
);

CREATE TABLE IF NOT EXISTS admins (
    email TEXT PRIMARY KEY,
    password_hash BLOB NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS resources (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,               -- guide | hotline
    title TEXT NOT NULL,
    description TEXT,
    data TEXT,
    visibility TEXT NOT NULL DEFAULT 'published',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS throttle (
    key TEXT PRIMARY KEY,
    failures INTEGER NOT NULL,
    window_start TEXT NOT NULL,
    locked_until TEXT
);

CREATE TABLE IF NOT EXISTS referral_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    referral_id TEXT NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
    event TEXT NOT NULL,
    actor TEXT NOT NULL,              -- 'survivor' | 'institution' | 'system'
    at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS evidence (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    sha256 TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    meta BLOB NOT NULL,               -- encrypted: filename, mime type, survivor's caption
    ledger_seq INTEGER NOT NULL,
    created_at TEXT NOT NULL
);

-- Append-only, hash-chained evidence ledger. Each entry commits to the previous one,
-- so any later edit or deletion of a past entry breaks the chain and is detectable.
CREATE TABLE IF NOT EXISTS ledger (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    evidence_sha256 TEXT NOT NULL,
    recorded_at TEXT NOT NULL,
    prev_hash TEXT NOT NULL,
    entry_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS safety (
    case_id TEXT PRIMARY KEY REFERENCES cases(id) ON DELETE CASCADE,
    duress_hash TEXT UNIQUE,
    trusted_contact BLOB,             -- encrypted with server pepper-derived key (needed to alert)
    coded_message TEXT,
    checkin_due_at TEXT,
    checkin_interval_minutes INTEGER,
    pending_release BLOB,             -- pre-sealed referral released if she misses a check-in
    pending_release_institution TEXT,
    pending_release_fields TEXT
);

CREATE TABLE IF NOT EXISTS partner_applications (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    created_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_verification'
);

CREATE TABLE IF NOT EXISTS outbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel TEXT NOT NULL,
    recipient_hint TEXT NOT NULL,     -- masked, e.g. +2519****12
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ussd_sessions (
    session_id TEXT PRIMARY KEY,
    state TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ref_inst ON referrals(institution_id);
CREATE INDEX IF NOT EXISTS idx_ref_case ON referrals(case_id);
"""

_lock = threading.RLock()


def connect() -> sqlite3.Connection:
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(settings.db_path, timeout=15, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA secure_delete = ON")  # overwrite deleted content on disk
    return conn


@contextmanager
def tx():
    """A connection with an open transaction, committed on success."""
    conn = connect()
    try:
        with _lock:
            yield conn
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


# Columns added after the first release; ALTER is skipped where they already exist.
MIGRATIONS = [
    "ALTER TABLE referrals ADD COLUMN masked_withdrawn_at TEXT",  # danger word used: she sees 'withdrawn', help continues
    "ALTER TABLE referrals ADD COLUMN safety_alert INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE referrals ADD COLUMN outcome TEXT",  # her answer to 'Did you get the help you needed?'
]


def init_db() -> None:
    with tx() as conn:
        conn.executescript(SCHEMA)
        cols = {r["name"] for r in conn.execute("PRAGMA table_info(referrals)")}
        for stmt in MIGRATIONS:
            if stmt.split("ADD COLUMN ")[1].split()[0] not in cols:
                conn.execute(stmt)


def now() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime | None = None) -> str:
    return (dt or now()).isoformat(timespec="seconds")


def parse(ts: str) -> datetime:
    return datetime.fromisoformat(ts)


def in_days(days: int) -> str:
    return iso(now() + timedelta(days=days))


def in_minutes(minutes: int) -> str:
    return iso(now() + timedelta(minutes=minutes))


def loads(s: str | None, default=None):
    return json.loads(s) if s else default
