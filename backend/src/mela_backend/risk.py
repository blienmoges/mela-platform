"""Risk triage.

Two parts:
1. A short structured safety check, adapted from lethality-risk indicators widely used in
   GBV response (e.g. threats to kill, strangulation, weapons, escalation, the person can find her).
   It produces a level and a safety plan; it is a triage aid, not a clinical diagnosis.
2. Free-text danger signals in English and Amharic, used by the report intake and the AI
   navigator to surface Urgent Safety guidance immediately.
"""

import re
from typing import Any

from pydantic import BaseModel

SAFETY_QUESTIONS = [
    {"id": "threat_to_kill", "weight": 3, "text": "Has the person threatened to kill you or your children?",
     "text_am": "ግለሰቡ አንቺን ወይም ልጆችሽን እንደሚገድል አስፈራርቶሻል?"},
    {"id": "strangled", "weight": 3, "text": "Has the person ever choked or strangled you?",
     "text_am": "ግለሰቡ አንገትሽን አንቆሽ ያውቃል?"},
    {"id": "weapon", "weight": 3, "text": "Does the person have or can they get a weapon (gun, knife)?",
     "text_am": "ግለሰቡ መሳሪያ (ጠመንጃ፣ ቢላዋ) አለው ወይም ማግኘት ይችላል?"},
    {"id": "escalating", "weight": 2, "text": "Has the violence become more frequent or more severe?",
     "text_am": "ጥቃቱ እየበዛ ወይም እየከፋ መጥቷል?"},
    {"id": "pregnant", "weight": 2, "text": "Are you pregnant or have you recently given birth?",
     "text_am": "ነፍሰ ጡር ነሽ ወይም በቅርቡ ወልደሻል?"},
    {"id": "controls_daily", "weight": 1, "text": "Does the person control your money, phone, or where you go?",
     "text_am": "ግለሰቡ ገንዘብሽን፣ ስልክሽን ወይም የምትሄጂበትን ይቆጣጠራል?"},
    {"id": "can_find_you", "weight": 2, "text": "If you left, could the person easily find you?",
     "text_am": "ብትሄጂ ግለሰቡ በቀላሉ ሊያገኝሽ ይችላል?"},
    {"id": "sexual_violence_72h", "weight": 3, "text": "Were you sexually assaulted in the last 72 hours?",
     "text_am": "ባለፉት 72 ሰዓታት ውስጥ ወሲባዊ ጥቃት ደርሶብሻል?"},
    {"id": "unsafe_now", "weight": 4, "text": "Are you in danger right now?",
     "text_am": "አሁን አደጋ ላይ ነሽ?"},
]

# Keyword signals. Kept deliberately broad: a false alarm shows safety info; a miss could cost a life.
DANGER_SIGNALS = {
    "immediate": ["right now", "he is here", "outside the door", "help me now", "going to kill", "will kill me",
                  "አሁን እዚህ ነው", "ሊገድለኝ", "ይገድለኛል", "እርዱኝ", "አድኑኝ"],
    "lethal": ["kill", "knife", "gun", "strangle", "choke", "weapon", "burn",
               "መግደል", "ቢላ", "ጠመንጃ", "አነቀኝ", "ሽጉጥ"],
    "sexual_recent": ["raped", "rape", "sexually assaulted", "forced me", "ተደፈርኩ", "አስገድዶ", "መደፈር"],
    "self_harm": ["kill myself", "end my life", "suicide", "don't want to live", "ራሴን ማጥፋት", "መኖር አልፈልግም"],
    "child": ["my daughter", "my child", "girl is", "child marriage", "ልጄ", "ያለ እድሜ ጋብቻ"],
}


class SafetyCheck(BaseModel):
    answers: dict[str, bool]
    language: str = "en"


def score_check(check: SafetyCheck) -> dict:
    score = 0
    flagged = []
    for q in SAFETY_QUESTIONS:
        if check.answers.get(q["id"]):
            score += q["weight"]
            flagged.append(q["id"])
    if "unsafe_now" in flagged:
        level = "immediate"
    elif score >= 7 or {"threat_to_kill", "strangled"} <= set(flagged):
        level = "high"
    elif score >= 3:
        level = "elevated"
    else:
        level = "standard"
    return {"level": level, "score": score, "flagged": flagged, "plan": safety_plan(level, flagged)}


def safety_plan(level: str, flagged: list[str]) -> list[dict]:
    plan: list[dict] = []
    if level == "immediate":
        plan.append({"priority": 1, "action": "Move to a safer place now if you can: a trusted neighbour, relative, or public place.",
                     "why": "Mela cannot dispatch emergency help. Your physical safety comes first."})
    if "sexual_violence_72h" in flagged:
        plan.append({"priority": 1, "action": "Go to the nearest One-Stop Centre or hospital within 72 hours.",
                     "why": "Medicine can prevent HIV and pregnancy if taken early. You do not have to involve police.",
                     "service_category": "healthcare"})
    if level in ("immediate", "high"):
        plan.append({"priority": 2, "action": "Ask a shelter network about a confidential safe place.",
                     "service_category": "shelter"})
        plan.append({"priority": 2, "action": "Set a duress phrase and a trusted contact in Mela.",
                     "why": "If someone forces you to open Mela, the phrase shows 'no record' and quietly alerts your contact."})
    if "controls_daily" in flagged:
        plan.append({"priority": 3, "action": "Assume your phone may be checked. Use Quick Exit and the disguised mode.",
                     "why": "Controlling partners often monitor phones."})
    if "can_find_you" in flagged or "weapon" in flagged:
        plan.append({"priority": 3, "action": "Talk to legal aid about protection options.", "service_category": "legal"})
    plan.append({"priority": 4, "action": "Agree a code word with someone you trust, and keep key documents somewhere safe.",
                 "service_category": "psychosocial"})
    return plan


def _hit(word: str, text: str) -> bool:
    # Latin words need word boundaries ("skill" must not match "kill"); Ge'ez script is matched as a substring.
    if word.isascii():
        return re.search(r"\b" + re.escape(word) + r"\b", text) is not None
    return word in text


def assess_text(text: str, structured: Any = None) -> dict:
    t = (text or "").lower()
    signals = sorted({name for name, words in DANGER_SIGNALS.items() if any(_hit(w, t) for w in words)})
    if structured is not None:
        if getattr(structured, "when", None) == "last_72_hours" and "sexual" in (getattr(structured, "incident_types", None) or []):
            signals.append("sexual_recent")
        if getattr(structured, "perpetrator_has_access", None):
            signals.append("perpetrator_access")
    signals = sorted(set(signals))
    if "immediate" in signals or "self_harm" in signals:
        level = "immediate"
    elif {"lethal", "sexual_recent"} & set(signals):
        level = "high"
    elif signals:
        level = "elevated"
    else:
        level = "standard"
    return {"level": level, "signals": signals, "show_urgent_safety": level in ("immediate", "high")}
