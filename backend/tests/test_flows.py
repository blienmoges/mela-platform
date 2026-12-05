"""End-to-end tests of the survivor, provider, USSD and insights flows."""

import os
import tempfile

os.environ["MELA_DATA_DIR"] = tempfile.mkdtemp(prefix="mela-test-")
os.environ["MELA_AI_ENABLED"] = "false"
os.environ["MELA_K_ANONYMITY"] = "2"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from mela_backend.main import app  # noqa: E402

API = "/api/v1"


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def report(client, rep: dict, share: dict | None = None, consent: bool = False, files=None, include=None):
    import json
    data = {"report": json.dumps(rep), "consent": str(consent).lower()}
    if share:
        data["share"] = json.dumps(share)
    if include is not None:
        data["include"] = json.dumps(include)
    return client.post(f"{API}/reports", data=data, files=files or [])


def creds(client, inst):
    c = client.get(f"{API}/demo/institution-credentials/{inst}").json()
    return {"X-Institution-Id": inst, "X-Institution-Secret": c["api_secret"]}, c["private_key"]


def test_directory_filters_and_detail(client):
    r = client.get(f"{API}/directory/institutions", params={"category": "legal", "region": "Addis Ababa"}).json()
    assert any(i["id"] == "ewla" for i in r["items"])
    d = client.get(f"{API}/directory/institutions/ewla").json()
    assert d["contact"]["telephone_hotline"] == "Contact details not yet confirmed"
    assert d["related_institutions"]
    assert client.get(f"{API}/directory/institutions", params={"q": "one-stop"}).json()["count"] >= 2


def test_assistance_review_consent_and_tracking(client):
    body = {"category": "legal", "institution_id": "ewla", "region": "Addis Ababa", "preferred_language": "am"}
    review = client.post(f"{API}/assistance/review", json=body).json()
    assert "No incident report" in review["summary"]
    assert client.post(f"{API}/assistance", json={**body, "consent": False}).status_code == 422
    res = client.post(f"{API}/assistance", json={**body, "consent": True}).json()
    token = res["access_token"]
    assert token.startswith("MELA-")
    t = client.post(f"{API}/track", json={"token": token}).json()
    assert t["state"] == "ok" and t["requests"][0]["status"] == "sent"
    assert t["requests"][0]["reference"].startswith("REQ-")
    assert t["requests"][0]["progress"][0]["state"] == "current"
    ref = res["referral"]
    t2 = client.post(f"{API}/track", json={"short_code": ref["short_code"], "pin": ref["pin"]}).json()
    assert t2["state"] == "ok" and "messages" not in t2["requests"][0]
    assert client.post(f"{API}/track", json={"short_code": ref["short_code"], "pin": "0000"}).json()["state"] == "unable_to_verify"
    assert client.post(f"{API}/track", json={"token": "MELA-AAAA-BBBB-CCCC-DDDD-EEEE"}).json()["state"] == "unable_to_verify"


def test_guided_report_full_journey(client):
    rep = {"incident_types": ["physical", "emotional"], "narrative": "He threatened me with a knife last night.",
           "when": "last_72_hours", "region": "Addis Ababa", "situational_context": "medical_counselling_no_police",
           "contact_method": "track_messages", "needs": ["healthcare", "psychosocial", "legal"], "safe_times": "morning"}
    share = {"institution_id": "menelik-ii"}
    pv = client.post(f"{API}/reports/preview", json={"report": rep, "share": share, "attachments": [
        {"filename": "voice-note-01.m4a", "include": True}, {"filename": "document-photo-01.jpg", "include": False}]}).json()
    assert "Excluded attachment: document-photo-01.jpg" in pv["sharing_summary"]["will_not_be_shared"]
    assert "legal" in pv["coverage_note"]
    assert "Menelik II" in pv["consent"]["checkbox_text"]

    assert report(client, rep, share, consent=False).status_code == 422
    files = [("files", ("voice-note-01.m4a", b"fake-audio", "audio/mp4")),
             ("files", ("document-photo-01.jpg", b"fake-photo", "image/jpeg"))]
    res = report(client, rep, share, consent=True, files=files, include=[True, False]).json()
    assert res["risk"]["level"] == "high"
    ref = res["referral"]
    assert ref["reference"].startswith("REF-") and len(ref["attachments"]) == 1
    h = {"X-Mela-Token": res["access_token"]}
    rid = ref["referral_id"]

    ph, key = creds(client, "menelik-ii")
    pk = {**ph, "X-Institution-Private-Key": key}
    opened = client.get(f"{API}/provider/referrals/{rid}", headers=pk).json()["shared_by_survivor"]
    assert opened["incident_types"] == ["physical", "emotional"] and opened["narrative"].startswith("He threatened")
    att = opened["attachments"][0]["evidence_id"]
    assert client.get(f"{API}/provider/referrals/{rid}/attachments/{att}", headers=pk).content == b"fake-audio"
    _, other_key = creds(client, "awsad")
    assert client.get(f"{API}/provider/referrals/{rid}", headers={**ph, "X-Institution-Private-Key": other_key}).status_code == 403

    client.post(f"{API}/provider/referrals/{rid}/status", headers=ph,
                json={"status": "accepted", "message_for_survivor": "Hello, your request has been received."})
    client.post(f"{API}/provider/referrals/{rid}/info-requests", headers=ph,
                json={"information_requested": "Preferred language and availability", "purpose": "To arrange an interpreter"})
    client.post(f"{API}/provider/referrals/{rid}/appointment", headers=ph, json={
        "appointment_type": "Confidential Healthcare & Psychosocial Intake", "proposed_datetime": "Tomorrow 10:00-11:00",
        "location_arrival": "Addis Ababa, private One-Stop wing"})

    d = client.get(f"{API}/me/referrals/{rid}", headers=h).json()
    assert d["status"] == "appointment_being_arranged"
    assert [p["state"] for p in d["progress"]] == ["done", "done", "current", "upcoming"]
    assert d["messages"][0]["text"].startswith("Hello")
    assert d["authorized_scope"]["attachments"][0]["filename"] == "voice-note-01.m4a"
    assert d["authorized_scope"]["text_description"].startswith("He threatened")
    req_id = d["info_requests"][0]["id"]
    client.post(f"{API}/me/referrals/{rid}/info-requests/{req_id}", headers=h,
                json={"response": "Amharic, mornings", "consent": True})
    client.post(f"{API}/me/referrals/{rid}/messages", headers=h, json={"text": "10 AM works, SMS only"})
    d = client.post(f"{API}/me/referrals/{rid}/appointment/confirm", headers=h).json()
    assert d["appointment"]["confirmed"] and d["status"] == "appointment_confirmed"
    thread = client.get(f"{API}/provider/referrals/{rid}/thread", headers=pk).json()
    assert any(t.get("content", {}).get("response") == "Amharic, mornings" for t in thread)
    assert any(t.get("content", {}).get("text") == "10 AM works, SMS only" for t in thread)

    w = client.post(f"{API}/me/referrals/{rid}/withdraw", headers=h, json={"reason": "prefer_not_to_specify"}).json()
    assert w["status"] == "withdrawn"
    assert client.get(f"{API}/provider/referrals/{rid}", headers=pk).status_code == 410
    assert client.get(f"{API}/provider/referrals/{rid}/attachments/{att}", headers=pk).status_code == 410


def test_tell_it_once_second_institution(client):
    res = report(client, {"narrative": "x", "needs": ["legal", "shelter"], "region": "Addis Ababa"}).json()
    h = {"X-Mela-Token": res["access_token"]}
    pv = client.post(f"{API}/me/share/preview", headers=h, json={"institution_id": "ewla", "fields": ["category", "region"]}).json()
    assert "Your full written account" in pv["will_not_see"]
    client.post(f"{API}/me/share", headers=h, json={"institution_id": "ewla", "fields": ["category", "region"], "consent": True})
    client.post(f"{API}/me/share", headers=h, json={"institution_id": "enws", "fields": ["needs"], "consent": True})
    me = client.get(f"{API}/me", headers=h).json()
    assert {r["institution"]["id"] for r in me["referrals"]} == {"ewla", "enws"}
    ph, key = creds(client, "ewla")
    rid = next(r["referral_id"] for r in me["referrals"] if r["institution"]["id"] == "ewla")
    shared = client.get(f"{API}/provider/referrals/{rid}", headers={**ph, "X-Institution-Private-Key": key}).json()["shared_by_survivor"]
    assert "narrative" not in shared and "needs" not in shared


def test_evidence_ledger(client):
    rep = report(client, {"mode": "quick", "narrative": "screenshots of threats"}).json()
    h = {"X-Mela-Token": rep["access_token"]}
    up = client.post(f"{API}/me/evidence", headers=h, data={"caption": "threat message"},
                     files={"file": ("shot.png", b"\x89PNG fake image bytes", "image/png")}).json()
    assert len(up["sha256"]) == 64
    assert client.get(f"{API}/me/evidence/{up['evidence_id']}/file", headers=h).content == b"\x89PNG fake image bytes"
    assert client.post(f"{API}/ledger/check", json={"sha256": up["sha256"]}).json()["recorded"]
    assert client.get(f"{API}/ledger/verify").json()["valid"]


def test_duress_phrase_shows_decoy_and_alerts(client):
    rep = report(client, {"mode": "quick", "narrative": "help"}).json()
    h = {"X-Mela-Token": rep["access_token"]}
    client.put(f"{API}/me/safety/duress", headers=h, json={
        "duress_phrase": "blue river morning", "trusted_contact_phone": "+251922123456",
        "coded_message": "Please bring the buna tomorrow"})
    r = client.post(f"{API}/track", json={"token": "Blue River  morning"}).json()
    assert r["state"] == "unable_to_verify"
    outbox = client.get(f"{API}/demo/outbox").json()
    assert outbox[0]["body"] == "Please bring the buna tomorrow"
    assert "123456" not in outbox[0]["recipient_hint"]


def test_checkin_timer_releases_referral(client):
    rep = report(client, {"mode": "quick", "narrative": "x", "needs": ["shelter"], "region": "Addis Ababa"}).json()
    h = {"X-Mela-Token": rep["access_token"]}
    client.put(f"{API}/me/safety/checkin", headers=h, json={"interval_minutes": 60, "release_to_institution": "enws",
                                                            "release_fields": ["category", "region"], "consent": True})
    stats = client.post(f"{API}/demo/fast-forward-checkins").json()
    assert stats["released"] >= 1
    me = client.get(f"{API}/me", headers=h).json()
    assert me["referrals"][0]["institution"]["id"] == "enws"


def test_navigator_fallback_detects_danger(client):
    r = client.post(f"{API}/navigator/chat", json={"messages": [
        {"role": "user", "content": "My name is Hanna, he said he will kill me, call me on 0911223344"}]}).json()
    assert r["risk"]["level"] in ("high", "immediate")
    assert r["urgent_safety"] is not None
    assert r["source"] == "directory"


def test_ussd_disguised_callback(client):
    def u(text):
        return client.post(f"{API}/ussd", data={"sessionId": "s1", "serviceCode": "*384#", "phoneNumber": "+251911555666",
                                                "text": text}).text
    assert u("").startswith("CON Buna Tips")
    assert "Mela" in u("7")
    final = u("7*2*2*1*1*1")
    assert final.startswith("END Sent privately")
    code = final.split("Code ")[1].split()[0]
    pin = final.split("PIN ")[1].split()[0]
    assert u(f"7*3*{code}*{pin}").startswith("END Request sent")


def test_insights_are_aggregate(client):
    s = client.get(f"{API}/insights/summary").json()
    assert "cases_by_region" in s and s["k_anonymity"] == 2
    assert "He threatened" not in str(s) and "+251" not in str(s)


def test_erase_everything(client):
    rep = report(client, {"mode": "quick", "narrative": "x"}).json()
    h = {"X-Mela-Token": rep["access_token"]}
    assert client.delete(f"{API}/me", headers=h).json()["erased"]
    assert client.get(f"{API}/me", headers=h).status_code == 404


def test_admin_partner_approval_publishes_to_directory(client):
    import json as _j

    from mela_backend.config import settings
    app = client.post(f"{API}/partners/applications", json={
        "organization_name": "Selam Women's Legal Aid", "primary_category": "legal", "city_region": "Hawassa", "region": "Sidama",
        "registration_number": "CSO-ET-48219", "contact_phone": "+251 11 000 0000", "official_email": "contact@example.org",
        "languages": ["am", "en", "om"], "services_description": "Free confidential legal consultation. Court accompaniment."}).json()
    creds_ = _j.loads((settings.data_dir / "demo_admin.json").read_text())
    assert client.post(f"{API}/admin/login", json={**creds_, "password": "wrong"}).status_code == 401
    tok = client.post(f"{API}/admin/login", json=creds_).json()["session_token"]
    ah = {"Authorization": f"Bearer {tok}"}
    assert client.get(f"{API}/admin/partners").status_code == 422 or client.get(f"{API}/admin/partners").status_code == 401
    lst = client.get(f"{API}/admin/partners", headers=ah).json()
    assert lst["counts"]["pending_approval"] >= 1
    pending = next(item for item in lst["items"] if item["application_id"] == app["application_id"])
    assert pending["region"] == "Sidama"
    ok = client.post(f"{API}/admin/partners/{app['application_id']}/approve", headers=ah, json={"internal_note": "verified"}).json()
    d = client.get(f"{API}/directory/institutions/{ok['institution_id']}").json()
    assert d["name"] == "Selam Women's Legal Aid"
    assert d["regions"] == ["Sidama"] and d["cities"] == ["Hawassa"]
    client.post(f"{API}/admin/resources", headers=ah, json={"title": "Safety Planning Checklist", "type": "guide",
                                                             "description": "Practical steps"})
    assert any(r["title"] == "Safety Planning Checklist" for r in client.get(f"{API}/resources").json())
    client.patch(f"{API}/admin/resources/what-is-gbv", headers=ah, json={"visibility": "hidden"})
    assert all(r["id"] != "what-is-gbv" for r in client.get(f"{API}/resources").json())


def test_navigator_topics(client):
    t = client.get(f"{API}/navigator/topics").json()
    assert len(t["suggested_questions"]) == 4


def test_never_routes_to_the_abusers_institution(client):
    # Police officer: police units are blocked even if she picks one.
    rep = {"incident_types": ["physical"], "region": "Addis Ababa", "needs": ["protection"], "perpetrator_relationship": "police_official"}
    r = report(client, rep, {"institution_id": "police-wcpu"}, consent=True)
    assert r.status_code == 422 and "will not send" in r.json()["detail"]
    # Her boss works at an institution she names: that institution can never receive it; others still can.
    rep = {"incident_types": ["physical"], "region": "Addis Ababa", "needs": ["protection"], "perpetrator_relationship": "workplace",
           "avoid_institutions": ["women-social-affairs"]}
    assert report(client, rep, {"institution_id": "women-social-affairs"}, consent=True).status_code == 422
    ok = report(client, rep, {"institution_id": "ewla"}, consent=True)
    assert ok.status_code == 201
    assert client.post(f"{API}/reports", data={"report": '{"perpetrator_relationship": "nonsense"}'}).status_code == 422


def test_danger_word_withdrawal_looks_real_but_help_continues(client):
    rep = {"incident_types": ["physical"], "region": "Addis Ababa", "needs": ["healthcare"]}
    res = report(client, rep, {"institution_id": "menelik-ii"}, consent=True).json()
    token, ref_id = res["access_token"], res["referral"]["referral_id"]
    h = {"X-Mela-Token": token}
    assert client.put(f"{API}/me/safety/danger-word", json={"danger_word": "mango"}, headers=h).status_code == 200
    w = client.post(f"{API}/me/referrals/{ref_id}/withdraw", json={"reason": "mango"}, headers=h).json()
    assert w["status"] == "withdrawn"
    # Anyone checking her phone sees a withdrawn request with no messages.
    me = client.get(f"{API}/me", headers=h).json()["referrals"][0]
    assert me["status"] == "withdrawn" and me["messages"] == [] and me["withdraw_reason"] != "mango"
    # The centre still has it, flagged so they keep helping safely.
    hdr, key = creds(client, "menelik-ii")
    inbox = client.get(f"{API}/provider/referrals", headers=hdr).json()
    item = next(i for i in inbox if i["referral_id"] == ref_id)
    assert item["safety_alert"] is True
    opened = client.get(f"{API}/provider/referrals/{ref_id}", headers={**hdr, "X-Institution-Private-Key": key}).json()
    assert opened["safety_alert"].startswith("SAFETY ALERT")


def test_did_you_get_help_outcome(client):
    res = report(client, {"incident_types": ["physical"], "region": "Addis Ababa", "needs": ["legal"]},
                 {"institution_id": "ewla"}, consent=True).json()
    h = {"X-Mela-Token": res["access_token"]}
    out = client.post(f"{API}/me/referrals/{res['referral']['referral_id']}/outcome", json={"outcome": "no"}, headers=h).json()
    assert out["outcome"] == "no" and all(a["id"] != "ewla" for a in out["alternatives"])
    assert client.get(f"{API}/me", headers=h).json()["referrals"][0]["outcome"] == "no"
    assert "help_received" in client.get(f"{API}/insights/summary").json()


def test_every_directory_institution_can_receive_referrals():
    """Every institution listed in the frontend directory (synced by scripts/sync-institutions.cjs)
    must exist in the backend, or a survivor who picks it has her referral refused."""
    import json
    from pathlib import Path

    from mela_backend.content import INSTITUTIONS

    listed = json.loads((Path(__file__).parents[1] / "src/mela_backend/regional_institutions.json").read_text())
    known = {i["id"] for i in INSTITUTIONS}
    assert [i["id"] for i in listed if i["id"] not in known] == []


def test_ledger_proof_for_report_attachment(client):
    import hashlib
    import json

    data = b"\x89PNG fake screenshot bytes"
    r = client.post("/api/v1/reports", data={"report": json.dumps({"incident_types": ["online"], "needs": ["legal"]})},
                    files=[("files", ("shot.png", data, "image/png"))])
    assert r.status_code == 201
    digest = hashlib.sha256(data).hexdigest()
    p = client.get(f"/api/v1/ledger/proof/{digest}").json()
    assert p["recorded"] and p["chain"]["valid"]
    e = p["entry"]
    assert e["entry_hash"] == hashlib.sha256(f"{e['prev_hash']}|{digest}|{p['recorded_at']}".encode()).hexdigest()
    tampered = hashlib.sha256(data + b"!").hexdigest()
    assert client.get(f"/api/v1/ledger/proof/{tampered}").json()["recorded"] is False
    assert client.get("/api/v1/ledger/proof/not-a-hash").status_code == 422
