"""Ask Mela: AI navigator in Amharic and English.

Safety layers, in order:
1. Danger screening runs first, on the raw message, with no AI involved. Urgent safety guidance
   is returned even if the AI is down.
2. Personal details (phone numbers, emails, ID-like numbers, "my name is ...") are redacted
   BEFORE anything leaves the server.
3. The model only recommends institutions from Mela's directory (passed as context) and is told
   never to invent contacts, give legal certainty, or ask who she is.
4. If the AI is unavailable or declines, a deterministic answer built from the directory is returned.
Nothing in the conversation is stored.
"""

import json
import os
import logging
import re
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from .. import db
from ..config import settings
from ..content import CATEGORIES, NAVIGATOR_STARTERS, NAVIGATOR_TOPICS, RIGHTS_GUIDES, URGENT_SAFETY
from ..core import alternatives_for, institution_public
from ..risk import assess_text

router = APIRouter(prefix="/navigator", tags=["Ask Mela (AI)"])
log = logging.getLogger("mela.ai")

_PII = [
    (re.compile(r"(\+?251|0)\s?9\d{2}[\s-]?\d{3}[\s-]?\d{3}"), "[phone]"),
    (re.compile(r"\+?\d[\d\s-]{7,}\d"), "[number]"),
    (re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+"), "[email]"),
    (re.compile(r"(?i)\b(my name is|i am called|call me)\s+[A-Za-zሀ-፿]+(\s+[A-Za-zሀ-፿]+)?"), r"\1 [name]"),
    (re.compile(r"(ስሜ)\s+\S+"), r"\1 [name]"),
    (re.compile(r"(?i)\b(kebele|house no\.?|house number)\s*[:#]?\s*\w+"), r"\1 [redacted]"),
]

_NEED_WORDS = {
    "healthcare": ["hospital", "doctor", "injur", "pregnan", "hiv", "medical", "hurt", "bleed", "raped", "rape",
                   "ሆስፒታል", "ሐኪም", "ሀኪም", "ጤና", "ቁስል", "ተደፈር", "ሕክምና", "ህክምና", "እርግዝና", "ደም", "ኤች"],
    "legal": ["law", "lawyer", "court", "divorce", "rights", "custody", "legal", "ሕግ", "ህግ", "ጠበቃ", "ፍርድ", "ፍቺ", "መብት"],
    "psychosocial": ["sad", "afraid", "scared", "depress", "talk to someone", "counsel", "trauma", "ፍርሃት", "ማማከር", "ጭንቀት", "ምክር", "አማካሪ", "ሐዘን", "ማውራት"],
    "shelter": ["shelter", "leave home", "nowhere to go", "safe place", "kicked out", "መጠለያ", "የምሄድበት", "መሸሸጊያ", "ቤት የለኝም"],
    "economic": ["money", "job", "work", "income", "depend", "ገንዘብ", "ሥራ"],
    "remote": ["phone", "online", "call", "ስልክ"],
}

SYSTEM_PROMPT = """You are Mela, a confidential guide for women and girls in Ethiopia affected by gender-based violence.
Mela means "a way / a solution" in Amharic.

How you help:
- Explain options, rights and services in simple, warm, non-judgmental language. Short paragraphs. No jargon.
- Answer in the language the user writes in (Amharic in Ge'ez script, or English). If language=am is given, answer in Amharic.
- Believe her. Never blame her, never question whether it "really" was violence, never tell her to stay for family reasons.
- She decides. Present choices, not instructions. Reporting to police is one option, never a requirement for help.
- Recommend services ONLY from the DIRECTORY provided below, by name. Never invent phone numbers, addresses, or organizations.
  Contact details in the directory are not yet confirmed; say she can request assistance through Mela.
- For legal questions, explain general rights under Ethiopian law (from the GUIDES) but say a legal aid provider can advise on her case.
- Never ask for her name, exact address, ID, or the other person's name. If she shares them, do not repeat them.
- Mela is not an emergency service. If she may be in danger now, first gently tell her to move to a safer place if she can,
  and to go to the nearest hospital or One-Stop Centre for urgent care.
- If she mentions sexual violence in the last 72 hours, tell her medical care within 72 hours can prevent HIV and pregnancy.
- If she mentions wanting to end her life, respond with care, urge her to reach a trusted person or health facility now.
- Keep answers under 180 words. End with one gentle question or 2-3 clear next steps she can take in Mela
  (Find Support, Request Assistance without a report, Report an Incident, Safety check)."""


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., max_length=4000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(..., min_length=1, max_length=30)
    language: Literal["am", "en"] = "en"
    region: str | None = None
    topic: str | None = Field(None, description="Browse-topic id, if she picked one")


def redact(text: str) -> str:
    for pattern, repl in _PII:
        text = pattern.sub(repl, text)
    return text


def detect_needs(text: str) -> list[str]:
    t = text.lower()
    return [cat for cat, words in _NEED_WORDS.items() if any(w in t for w in words)]


def _directory_context(needs: list[str], region: str | None) -> list[dict]:
    with db.tx() as conn:
        rows = [institution_public(r) for r in conn.execute("SELECT * FROM institutions").fetchall()]
    ranked = []
    for d in rows:
        score = sum(2 for n in needs if n in d["categories"]) + (1 if region and region in d["regions"] else 0)
        ranked.append((score, d))
    ranked.sort(key=lambda x: -x[0])
    return [{"id": d["id"], "name": d["name"], "type": d["badge"], "summary": d["summary"],
             "coverage": d["coverage"], "capacity": d["capacity"]["status"]} for _, d in ranked[:6]]


# Reviewed knowledge-base answers used when the AI is off or unavailable.
KB = [
    {"match": ["counsel", "without reporting", "without police", "ያለ ፖሊስ", "ፖሊስ ሳ", "ሳላሳውቅ", "ሳልናገር", "ማማከር"],
     "needs": ["psychosocial", "healthcare"],
     "en": "Yes. You can receive counselling and medical care without reporting to the police. Reporting is your choice, "
           "and support services do not require a police report. One-Stop Centres and counselling services can help you "
           "confidentially. Through Mela you can request assistance without filing any report.",
     "am": "አዎ። ለፖሊስ ሳታመለክቺ የማማከር አገልግሎትና የሕክምና እርዳታ ማግኘት ትችያለሽ። ሪፖርት ማድረግ ያንቺ ምርጫ ነው። "
           "በMela በኩል ምንም ሪፖርት ሳታስገቢ እርዳታ መጠየቅ ትችያለሽ።"},
    {"match": ["legal assistance", "legal aid", "lawyer", "ጠበቃ", "የሕግ"],
     "needs": ["legal"],
     "en": "Free legal advice and representation for women is offered by legal aid organizations such as the Ethiopian "
           "Women Lawyers Association (EWLA), which works in Addis Ababa and regional chapters. You can ask about your "
           "rights in family matters, violence at home, or work, without going to the police first.",
     "am": "የኢትዮጵያ ሴቶች የሕግ ባለሙያዎች ማኅበር (ኢሴሕማ) ለሴቶች ነፃ የሕግ ምክርና ውክልና ይሰጣል። ፖሊስ ጋር ሳትሄጂ ስለ መብቶችሽ መጠየቅ ትችያለሽ።"},
    {"match": ["economic abuse", "economic violence", "money", "ገንዘብ", "ኢኮኖሚ"],
     "needs": ["economic", "legal"],
     "en": "Economic abuse is when someone controls your money or resources to control you: taking your income, stopping "
           "you from working, refusing money for basic needs, or making you ask permission for every expense. It is a "
           "recognized form of gender-based violence. Legal aid and livelihood programmes can help.",
     "am": "ኢኮኖሚያዊ ጥቃት ማለት አንድ ሰው አንቺን ለመቆጣጠር ገንዘብሽን ወይም ሀብትሽን ሲቆጣጠር ነው፤ ገቢሽን መውሰድ፣ ከሥራ ማገድ፣ ለመሠረታዊ ፍላጎቶች ገንዘብ መከልከል።"},
    {"match": ["online", "threatening me online", "social media", "photos", "images", "telegram", "facebook", "tiktok", "ኦንላይን"],
     "needs": ["legal", "psychosocial"],
     "en": "If someone threatens you online: do not reply or negotiate. Take screenshots showing the date, username and link, "
           "and save them in your Mela evidence locker (each file gets a tamper-evident timestamp). Report the account to the "
           "platform, change your passwords and turn on two-step verification. Sharing intimate images without consent is abuse, "
           "and legal aid can explain your options.",
     "am": "አንድ ሰው በኦንላይን ቢያስፈራራሽ፡ አትመልሺ። ቀንና የተጠቃሚ ስም የሚያሳይ ስክሪንሾት አንሺ፣ በMela ማስረጃ ማስቀመጫ አስቀምጪ፣ ለመድረኩ ሪፖርት አድርጊ፣ የይለፍ ቃልሽን ቀይሪ።"},
]


def _urgent_prefix(risk: dict, language: str) -> str:
    if not risk["show_urgent_safety"]:
        return ""
    return ("If you are in danger right now, move to a safer place if you can. Mela cannot send emergency help.\n\n"
            if language == "en" else "አሁን አደጋ ላይ ከሆንሽ፣ ከተቻለ ወደ ደህንነቱ የተጠበቀ ቦታ ሂጂ። Mela የአስቸኳይ ጊዜ እርዳታ መላክ አይችልም።\n\n")


def kb_answer(text: str, language: str) -> dict | None:
    t = text.lower()
    for item in KB:
        if any(m in t for m in item["match"]):
            return {"text": item[language] if language in item else item["en"], "needs": item["needs"]}
    return None


def _fallback_reply(needs: list[str], risk: dict, suggestions: list[dict], language: str) -> str:
    lines = []
    if risk["show_urgent_safety"]:
        lines.append(URGENT_SAFETY["disclaimer"]["body"] if language == "en" else
                     "Mela የአስቸኳይ ጊዜ አገልግሎት አይደለም። አሁን አደጋ ላይ ከሆንሽ፣ ከተቻለ ወደ ደህንነቱ የተጠበቀ ቦታ ሂጂ፣ በአቅራቢያ ወደሚገኝ ሆስፒታል ወይም የአንድ ማዕከል አገልግሎት ሂጂ።")
    if language == "am":
        lines.append("ስላጋራሽኝ አመሰግናለሁ። የሆነው ነገር ያንቺ ጥፋት አይደለም፣ እና የምትፈልጊውን ድጋፍ የመምረጥ መብት አለሽ።")
        if suggestions:
            lines.append("ሊረዱሽ የሚችሉ ተቋማት፦ " + "፣ ".join(s["name"] for s in suggestions[:3]) + "።")
        lines.append("ሪፖርት ሳታደርጊ እርዳታ መጠየቅ ትችያለሽ፣ ወይም የደህንነት ፍተሻውን መሞከር ትችያለሽ።")
    else:
        lines.append("Thank you for telling me. What happened is not your fault, and you get to choose what support you want.")
        if suggestions:
            lines.append("Services that may help: " + ", ".join(s["name"] for s in suggestions[:3]) + ".")
        lines.append("You can request assistance without filing a report, or take the confidential safety check first.")
    return "\n\n".join(lines)


def _ask_groq(messages: list[dict], context: dict) -> str | None:
    """Groq's OpenAI-compatible chat API. Same system prompt, same redacted messages, nothing stored."""
    import httpx

    try:
        r = httpx.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {settings.groq_api_key}"},
            json={
                "model": settings.groq_model,
                "temperature": 0.3,
                "max_tokens": 1200,
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "system", "content": "DIRECTORY and GUIDES (JSON):\n" + json.dumps(context, ensure_ascii=False)},
                    *messages,
                ],
            },
            timeout=30.0,
        )
        r.raise_for_status()
        text = (r.json()["choices"][0]["message"].get("content") or "").strip()
    except Exception as e:  # any auth / network / API failure falls back to the deterministic answer
        log.warning("Groq unavailable: %s", type(e).__name__)
        return None
    return text or None


def _ask_ai(messages: list[dict], context: dict) -> tuple[str | None, str | None]:
    """Claude when an Anthropic key is set, otherwise Groq when GROQ_API_KEY is set. Returns (reply, provider)."""
    if not settings.ai_enabled:
        return None, None
    if os.environ.get("ANTHROPIC_API_KEY"):
        reply = _ask_claude(messages, context)
        if reply:
            return reply, "claude"
    if settings.groq_api_key:
        reply = _ask_groq(messages, context)
        if reply:
            return reply, "groq"
    return None, None


def _ask_claude(messages: list[dict], context: dict) -> str | None:
    if not settings.ai_enabled:
        return None
    try:
        import anthropic
    except ImportError:
        return None
    try:
        client = anthropic.Anthropic(timeout=30.0, max_retries=1)
        response = client.beta.messages.create(
            model=settings.ai_model,
            max_tokens=2000,
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            output_config={"effort": "low"},
            system=[
                {"type": "text", "text": SYSTEM_PROMPT},
                {"type": "text", "text": "DIRECTORY and GUIDES (JSON):\n" + json.dumps(context, ensure_ascii=False)},
            ],
            messages=messages,
        )
    except Exception as e:  # any auth / network / API failure falls back to the deterministic answer
        log.warning("AI unavailable: %s", type(e).__name__)
        return None
    if response.stop_reason == "refusal":
        return None
    text = "".join(b.text for b in response.content if b.type == "text").strip()
    return text or None


@router.get("/topics", summary="Browse topics, suggested questions, privacy & AI scope")
def topics():
    return {"topics": NAVIGATOR_TOPICS, "suggested_questions": NAVIGATOR_STARTERS,
            "privacy_scope": ("Mela AI retrieves reviewed public resources. It does not access confidential reports or "
                              "attachments, and is not a counsellor, lawyer, or doctor."),
            "input_hint": "Avoid sharing names or private identifiers.",
            "voice_note": "Private voice recordings are never sent to AI for automatic transcription."}


@router.post("/chat", summary="Ask Mela: confidential AI guidance (nothing stored)")
def chat(req: ChatRequest):
    latest = req.messages[-1].content
    risk = assess_text(latest)
    all_user_text = " ".join(m.content for m in req.messages if m.role == "user")
    needs = detect_needs(all_user_text)
    if "sexual_recent" in risk["signals"] and "healthcare" not in needs:
        needs.insert(0, "healthcare")
    directory = _directory_context(needs, req.region)
    guides = [{"title": g["title"], "summary": g["summary"], "points": g["body"]} for g in RIGHTS_GUIDES]
    safe_messages = [{"role": m.role, "content": redact(m.content)} for m in req.messages]
    while safe_messages and safe_messages[0]["role"] != "user":
        safe_messages = safe_messages[1:]
    if not safe_messages or safe_messages[-1]["role"] != "user":
        from fastapi import HTTPException
        raise HTTPException(422, "The last message must be from the user")
    safe_messages[-1]["content"] = f"[language={req.language}; risk_signals={','.join(risk['signals']) or 'none'}]\n" + safe_messages[-1]["content"]

    # Amharic: a reviewed answer beats machine-written Amharic, which can contain unsafe mistakes.
    reviewed_am = kb_answer(latest, "am") if req.language == "am" else None
    reply, _provider = (None, None) if reviewed_am else _ask_ai(safe_messages, {"directory": directory, "guides": guides})
    kb = None if reply else (reviewed_am or kb_answer(latest, req.language))
    if kb:
        needs = kb["needs"] + [n for n in needs if n not in kb["needs"]]
    with db.tx() as conn:
        suggestions = [s for n in (needs or [None]) for s in alternatives_for(conn, n, req.region)]
    seen, uniq = set(), []
    for s in suggestions:
        if s["id"] not in seen:
            seen.add(s["id"])
            uniq.append(s)
    return {
        "reply": reply or ((_urgent_prefix(risk, req.language) + kb["text"]) if kb else _fallback_reply(needs, risk, uniq, req.language)),
        "source": "ai" if reply else ("knowledge_base" if kb else "directory"),
        "risk": risk,
        "urgent_safety": URGENT_SAFETY if risk["show_urgent_safety"] else None,
        "detected_needs": [c for c in CATEGORIES if c["id"] in needs],
        "suggested_institutions": uniq[:4],
        "suggested_actions": [
            {"id": "request_assistance", "label": "Request assistance without a report"},
            {"id": "safety_check", "label": "Take the confidential safety check"},
            {"id": "report", "label": "Report an incident (you choose who sees it)"},
        ],
        "privacy": "This conversation is not saved. Personal details are removed before AI processing.",
    }
