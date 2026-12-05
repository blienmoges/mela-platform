"""USSD channel for basic phones (Africa's Talking callback format).

The menu is disguised: dialling the code opens "Buna Tips", a harmless coffee-tips service.
Pressing 7 on that screen opens Mela. Someone glancing at her phone sees coffee tips.

Africa's Talking POSTs form fields: sessionId, serviceCode, phoneNumber, text ("7*2*1" = choices so far).
Respond with plain text starting "CON " (continue) or "END " (finish). Max ~182 characters per screen.
"""

from fastapi import APIRouter, Form
from fastapi.responses import PlainTextResponse

from .. import db
from ..core import alternatives_for, create_case, create_referral, open_case

router = APIRouter(tags=["SMS & USSD"])

NEEDS = {"1": "healthcare", "2": "legal", "3": "psychosocial", "4": "shelter"}
NEED_MENU = "1. Health care\n2. Legal help\n3. Someone to talk to\n4. Safe shelter"
REGIONS = {"1": "Addis Ababa", "2": "Oromia", "3": "Amhara", "4": "Sidama", "5": "Tigray", "6": "Somali"}
REGION_MENU = "1. Addis Ababa\n2. Oromia\n3. Amhara\n4. Sidama\n5. Tigray\n6. Somali"
TIMES = {"1": "morning", "2": "afternoon", "3": "evening"}

TIPS = [
    "Rinse the jebena with hot water first: the buna stays warm longer.",
    "Roast beans until they crack twice for a richer aroma.",
]


def con(text: str) -> PlainTextResponse:
    return PlainTextResponse("CON " + text)


def end(text: str) -> PlainTextResponse:
    return PlainTextResponse("END " + text)


@router.post("/ussd", summary="USSD callback (Africa's Talking). Disguised as 'Buna Tips'; press 7 for Mela.")
def ussd(sessionId: str = Form(""), serviceCode: str = Form(""), phoneNumber: str = Form(""), text: str = Form("")):
    parts = [p for p in text.split("*")] if text else []

    if not parts:
        return con("Buna Tips\n1. Today's coffee tip\n2. Buna ceremony guide\n0. Exit")
    if parts[0] == "1":
        return end(TIPS[0])
    if parts[0] == "2":
        return end("Three rounds: Abol, Tona, Baraka. Share with neighbours. " + TIPS[1])
    if parts[0] != "7":
        return end("Thank you for using Buna Tips.")

    p = parts[1:]
    if not p:
        return con("Mela - private\n1. Find help near me\n2. Ask for a safe call back\n3. Check my request\n4. Know your rights\n0. Exit")

    choice, rest = p[0], p[1:]

    if choice == "1":  # find help
        if not rest:
            return con("What help do you need?\n" + NEED_MENU)
        if len(rest) == 1:
            return con("Your region?\n" + REGION_MENU)
        need, region = NEEDS.get(rest[0]), REGIONS.get(rest[1])
        with db.tx() as conn:
            alts = alternatives_for(conn, need, region, limit=3)
        if not alts:
            return end("No listed service yet. Choose 2 to ask for a safe call back.")
        lines = [f"- {a['name'][:40]}" + (" (full)" if a["capacity"] == "full" else "") for a in alts]
        return end("Services:\n" + "\n".join(lines) + "\nDial again, 7 then 2 for a safe call back.")

    if choice == "2":  # safe call back
        if not rest:
            return con("What help do you need?\n" + NEED_MENU)
        if len(rest) == 1:
            return con("Your region?\n" + REGION_MENU)
        if len(rest) == 2:
            return con("When is it safe to call?\n1. Morning\n2. Afternoon\n3. Evening")
        need, region, when = NEEDS.get(rest[0]), REGIONS.get(rest[1]), TIMES.get(rest[2])
        if not (need and region and when):
            return end("Sorry, that choice is not valid. Please dial again.")
        with db.tx() as conn:
            alts = alternatives_for(conn, need, region, limit=1)
        if not alts:
            return end("No service available for that choice yet. Please dial again later.")
        target = alts[0]
        if len(rest) == 3:
            return con(f"Share your need, region, safe time and THIS phone number with {target['name'][:45]}?\n1. Yes\n2. No")
        if rest[3] != "1":
            return end("Nothing was shared. You are safe to close.")
        content = {"needs": [need], "safe_contact": phoneNumber, "safe_times": when, "preferred_language": "am"}
        _, token = create_case("assistance", content, category=need, region=region, language="am", channel="ussd")
        case = open_case(token)
        with db.tx() as conn:
            ref = create_referral(conn, case, target["id"],
                                  ["category", "region", "preferred_language", "safe_contact", "safe_times"])
        return end(f"Sent privately. They will call in the {when}.\nCode {ref['short_code']} PIN {ref['pin']}\nNote code+PIN to check status. Nothing is sent by SMS.")

    if choice == "3":  # track
        if not rest:
            return con("Enter your 6-digit code")
        if len(rest) == 1:
            return con("Enter your 4-digit PIN")
        from .. import crypto
        with db.tx() as conn:
            ref = conn.execute("SELECT * FROM referrals WHERE short_code=?", (rest[0].strip(),)).fetchone()
            if not ref or not crypto.constant_eq(ref["pin_hash"], crypto.phrase_hash(rest[1])):
                return end("No record found.")
            from ..core import STATUS_LABELS
            status = "revoked" if ref["revoked_at"] else ref["status"]
        return end(STATUS_LABELS.get(status, status)[:160])

    if choice == "4":
        return end("Violence at home is a crime in Ethiopia. You can get free legal advice and medical care without going to police. Care within 72 hrs after rape prevents HIV.")

    return end("Goodbye.")
