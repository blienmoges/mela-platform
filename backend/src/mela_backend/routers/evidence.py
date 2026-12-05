"""Evidence locker: encrypted at rest with the survivor's key, fingerprinted (SHA-256) and
timestamped in an append-only hash-chained ledger, so she can later show the file existed,
unchanged, at that time. Files never touch her phone's gallery."""

from fastapi import APIRouter, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response

from .. import crypto, db
from ..config import settings
from ..core import evidence_certificates, ledger_append, ledger_verify, new_id, open_case

router = APIRouter(tags=["Evidence locker"])

ALLOWED = {"image/jpeg", "image/png", "image/webp", "image/heic", "audio/mpeg", "audio/mp4", "audio/ogg",
           "audio/webm", "audio/wav", "video/mp4", "video/webm", "application/pdf", "text/plain"}


@router.post("/me/evidence", status_code=201, summary="Add a photo, screenshot, voice note, video or document")
async def upload(file: UploadFile = File(...), caption: str = Form(""), x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    if file.content_type not in ALLOWED:
        raise HTTPException(415, f"Unsupported file type {file.content_type}")
    data = await file.read()
    if len(data) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"File larger than {settings.max_upload_mb} MB")
    digest = crypto.sha256_hex(data)
    ev_id = new_id("ev")
    settings.evidence_dir.mkdir(parents=True, exist_ok=True)
    (settings.evidence_dir / f"{ev_id}.bin").write_bytes(crypto.encrypt_bytes(case.key, data))
    meta = crypto.encrypt_json(case.key, {"filename": file.filename, "mime": file.content_type, "caption": caption[:500]})
    with db.tx() as conn:
        seq, at, entry = ledger_append(conn, digest)
        conn.execute("INSERT INTO evidence (id, case_id, sha256, size_bytes, meta, ledger_seq, created_at) VALUES (?,?,?,?,?,?,?)",
                     (ev_id, case.id, digest, len(data), meta, seq, at))
    return {"evidence_id": ev_id, "sha256": digest, "recorded_at": at, "ledger_seq": seq, "entry_hash": entry,
            "notice": "Stored encrypted. Delete the original from your phone's gallery if it is not safe to keep."}


@router.get("/me/evidence", summary="List evidence with captions")
def list_evidence(x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        rows = conn.execute("SELECT * FROM evidence WHERE case_id=? ORDER BY created_at", (case.id,)).fetchall()
    return [{"evidence_id": r["id"], "sha256": r["sha256"], "size_bytes": r["size_bytes"], "recorded_at": r["created_at"],
             **crypto.decrypt_json(case.key, r["meta"])} for r in rows]


@router.get("/me/evidence/{evidence_id}/file", summary="Download (decrypted) evidence file")
def download(evidence_id: str, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        r = conn.execute("SELECT * FROM evidence WHERE id=? AND case_id=?", (evidence_id, case.id)).fetchone()
    if not r:
        raise HTTPException(404, "Not found")
    meta = crypto.decrypt_json(case.key, r["meta"])
    data = crypto.decrypt_bytes(case.key, (settings.evidence_dir / f"{evidence_id}.bin").read_bytes())
    return Response(data, media_type=meta["mime"], headers={"Cache-Control": "no-store"})


@router.get("/me/evidence/certificates", summary="Integrity certificates for all her evidence")
def certificates(x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        certs = evidence_certificates(conn, case.id)
        chain = ledger_verify(conn)
    return {"certificates": certs, "ledger": chain,
            "how_to_verify": "Compute SHA-256 of the original file and compare with 'sha256'. Then check the entry exists "
                             "in the public ledger with the same hash and time: POST /api/v1/ledger/check."}


@router.delete("/me/evidence/{evidence_id}", summary="Delete one evidence file (its ledger fingerprint stays)")
def delete_evidence(evidence_id: str, x_mela_token: str = Header(...)):
    case = open_case(x_mela_token)
    with db.tx() as conn:
        cur = conn.execute("DELETE FROM evidence WHERE id=? AND case_id=?", (evidence_id, case.id))
    if not cur.rowcount:
        raise HTTPException(404, "Not found")
    (settings.evidence_dir / f"{evidence_id}.bin").unlink(missing_ok=True)
    return {"deleted": True}


@router.get("/ledger/verify", summary="Public: verify the whole evidence ledger chain is intact")
def verify():
    with db.tx() as conn:
        return ledger_verify(conn)


@router.post("/ledger/check", summary="Public: was this fingerprint recorded, and when? (for courts / lawyers)")
def check(body: dict):
    digest = str(body.get("sha256", "")).lower()
    with db.tx() as conn:
        rows = conn.execute("SELECT seq, recorded_at, entry_hash, prev_hash FROM ledger WHERE evidence_sha256=?", (digest,)).fetchall()
        chain = ledger_verify(conn)
    return {"sha256": digest, "recorded": bool(rows), "entries": [dict(r) for r in rows], "chain_valid": chain["valid"],
            "note": "Only fingerprints are public. No file, no case, no person is identifiable from the ledger."}



@router.get("/ledger/proof/{sha256}", summary="Public: proof that a file existed, unchanged, at a time (for courts / lawyers)")
def proof(sha256: str):
    """Everything a court needs to check one fingerprint without trusting Mela's word: when it was
    recorded, its place in the chain (the entry before and after), and whether the whole chain still
    recomputes. Only fingerprints are public: no file, case or person can be identified from them."""
    digest = sha256.strip().lower()
    if len(digest) != 64 or any(ch not in "0123456789abcdef" for ch in digest):
        raise HTTPException(422, "A SHA-256 fingerprint is 64 hexadecimal characters")
    with db.tx() as conn:
        row = conn.execute("SELECT * FROM ledger WHERE evidence_sha256=? ORDER BY seq LIMIT 1", (digest,)).fetchone()
        chain = ledger_verify(conn)
        total = conn.execute("SELECT COUNT(*) AS n FROM ledger").fetchone()["n"]
        if not row:
            return {"sha256": digest, "recorded": False, "chain": {**chain, "total": total}}
        nxt = conn.execute("SELECT entry_hash FROM ledger WHERE seq>? ORDER BY seq LIMIT 1", (row["seq"],)).fetchone()
    return {
        "sha256": digest,
        "recorded": True,
        "recorded_at": row["recorded_at"],
        "entry": {"seq": row["seq"], "prev_hash": row["prev_hash"], "entry_hash": row["entry_hash"],
                  "next_hash": nxt["entry_hash"] if nxt else None,
                  "formula": "entry_hash = SHA-256(prev_hash | file_sha256 | recorded_at)"},
        "chain": {**chain, "total": total},
    }
