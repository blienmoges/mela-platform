"""Static content: directory seed, categories, regions, languages, rights guides, safety copy,
and the guided-report schema.

Directory entries describe publicly documented mandates only. Contact details are deliberately
left unconfirmed: Mela never publishes a phone number or address it has not verified.
Amharic strings marked review_status="draft" need native-speaker review before launch.
"""

LANGUAGES = [
    {"code": "am", "name": "አማርኛ (Amharic)", "status": "active", "note": "Reviewed for public pages & AI guidance"},
    {"code": "en", "name": "English", "status": "active", "note": "Complete"},
    {"code": "om", "name": "Afaan Oromoo", "status": "coming_soon", "note": "Translation review planned"},
    {"code": "ti", "name": "ትግርኛ (Tigrinya)", "status": "coming_soon", "note": "Translation review planned"},
    {"code": "so", "name": "Af-Soomaali", "status": "coming_soon", "note": "Translation review planned"},
]

REGIONS = [
    "Addis Ababa", "Afar", "Amhara", "Benishangul-Gumuz", "Central Ethiopia", "Dire Dawa",
    "Gambela", "Harari", "Oromia", "Sidama", "Somali", "South Ethiopia",
    "South West Ethiopia Peoples'", "Tigray", "SNNPR", "National", "Other",
]

CATEGORIES = [
    {"id": "healthcare", "label": "Healthcare", "label_am": "የጤና አገልግሎት",
     "description": "Medical care & One-Stop Centres"},
    {"id": "legal", "label": "Legal & Justice", "label_am": "ሕግና ፍትሕ",
     "description": "Rights advice & legal aid"},
    {"id": "psychosocial", "label": "Psychosocial Support", "label_am": "የሥነ-ልቦና ድጋፍ",
     "description": "Counselling & mental health"},
    {"id": "shelter", "label": "Safety & Shelters", "label_am": "ደህንነትና መጠለያ",
     "description": "Protection & shelter referrals"},
    {"id": "protection", "label": "Safety & Protection", "label_am": "ደህንነትና ጥበቃ",
     "description": "Safety planning and authorized protection services"},
    {"id": "rehabilitation", "label": "Rehabilitation & Reintegration", "label_am": "መልሶ ማቋቋም",
     "description": "Long-term recovery and community support services"},
    {"id": "economic", "label": "Economic Empowerment", "label_am": "ኢኮኖሚያዊ አቅም",
     "description": "Livelihood & skills support"},
    {"id": "remote", "label": "Remote Assistance", "label_am": "የርቀት ድጋፍ",
     "description": "Verified remote support lines"},
]

_UNCONFIRMED = {
    "public_office_address": "Not yet confirmed",
    "telephone_hotline": "Contact details not yet confirmed",
    "website_email": "Link not yet verified",
    "operating_hours": "Availability not confirmed",
    "eligibility_cost": "Not yet confirmed",
    "accessibility": "Details not yet confirmed",
}

INSTITUTIONS = [
    {
        "id": "ewla",
        "name": "Ethiopian Women Lawyers Association (EWLA)",
        "badge": "Legal Aid",
        "categories": ["legal"],
        "org_type": "Non-governmental women's rights & legal aid organization",
        "summary": "Legal aid, legal advocacy, and legal consultation for women and survivors of gender-based violence.",
        "description": "An Ethiopian non-governmental women's rights organization providing legal aid, legal education, and advocacy for women and girls experiencing gender-based violence.",
        "role": "Helps survivors understand their rights under Ethiopian law, access free legal consultation, and navigate civil or criminal protection pathways at their own choice.",
        "services": [
            "Free legal advice and rights information for women",
            "Legal aid and representation support in family and GBV-related matters",
            "Guidance on legal procedures and protection pathways",
        ],
        "coverage": "Addis Ababa & Regional Chapters",
        "regions": ["Addis Ababa", "Amhara", "Oromia", "Sidama", "South Ethiopia"],
        "cities": ["Addis Ababa"],
        "languages": ["am", "en"],
        "listing": "public_directory",
        "remote": True,
        "accessibility_documented": False,
        "related": ["menelik-ii", "enws", "awsad"],
        "source": "Public organizational mandate",
    },
    {
        "id": "menelik-ii",
        "name": "Menelik II Hospital One-Stop Centre",
        "badge": "Healthcare",
        "categories": ["healthcare", "psychosocial"],
        "org_type": "Public hospital One-Stop Centre",
        "summary": "Integrated GBV medical treatment, emergency healthcare, and coordinated support services.",
        "description": "A hospital-based One-Stop Centre bringing medical care, psychosocial support, and police and legal coordination for GBV survivors under one roof.",
        "role": "Provides urgent medical care and forensic documentation and coordinates follow-up services so survivors do not have to retell their story at every step.",
        "services": [
            "Emergency medical care and treatment after sexual violence",
            "Psychosocial first aid and counselling referral",
            "Coordination with police and legal aid when the survivor chooses",
        ],
        "coverage": "Addis Ababa",
        "regions": ["Addis Ababa"],
        "cities": ["Addis Ababa"],
        "languages": ["am"],
        "listing": "public_directory",
        "remote": False,
        "accessibility_documented": False,
        "related": ["gandhi", "ewla", "enws"],
        "source": "Public organizational mandate",
    },
    {
        "id": "gandhi",
        "name": "Gandhi Memorial Hospital One-Stop Centre",
        "badge": "Healthcare",
        "categories": ["healthcare", "psychosocial"],
        "org_type": "Public hospital One-Stop Centre",
        "summary": "Integrated GBV healthcare, reproductive medical care, and survivor support.",
        "description": "A hospital-based One-Stop Centre focused on reproductive and maternal health care for women and girls, including survivors of sexual violence.",
        "role": "Offers clinical care and reproductive health services for survivors and links them to other support services.",
        "services": [
            "Clinical management of rape and reproductive health care",
            "Survivor support and referral to counselling",
        ],
        "coverage": "Addis Ababa",
        "regions": ["Addis Ababa"],
        "cities": ["Addis Ababa"],
        "languages": ["am"],
        "listing": "public_directory",
        "remote": False,
        "accessibility_documented": False,
        "related": ["menelik-ii", "awsad"],
        "source": "Public organizational mandate",
    },
    {
        "id": "enws",
        "name": "Ethiopian Network of Women Shelters (ENWS)",
        "badge": "Shelter & Protection",
        "categories": ["shelter", "psychosocial", "economic", "protection"],
        "org_type": "National network of women's shelters",
        "summary": "Shelter coordination, protection, psychosocial counselling, and economic empowerment.",
        "description": "A national network coordinating safe shelters for women and girls escaping violence.",
        "role": "Coordinates safe shelter placement and recovery support. Shelter locations are kept confidential for residents' safety.",
        "services": [
            "Safe shelter placement and coordination",
            "Psychosocial counselling",
            "Economic empowerment and reintegration support",
        ],
        "coverage": "National Network (Shelter locations confidential)",
        "regions": REGIONS,
        "cities": [],
        "languages": ["am"],
        "listing": "public_directory",
        "remote": False,
        "accessibility_documented": False,
        "related": ["awsad", "ewla"],
        "source": "Public organizational mandate",
    },
    {
        "id": "awsad",
        "name": "Association for Women's Sanctuary and Development (AWSAD)",
        "badge": "Shelter & Rehab",
        "categories": ["shelter", "rehabilitation", "economic", "psychosocial"],
        "org_type": "Non-governmental shelter and rehabilitation organization",
        "summary": "Safe shelter, holistic rehabilitation, and skills recovery support for survivors.",
        "description": "Provides safe shelter, rehabilitation, and skills training to help survivors rebuild their lives.",
        "role": "Offers temporary safe housing and long-term rehabilitation, including skills training and reintegration.",
        "services": [
            "Temporary safe shelter",
            "Counselling and rehabilitation",
            "Skills training and livelihood support",
        ],
        "coverage": "Addis Ababa & Regional (Addresses protected)",
        "regions": ["Addis Ababa", "Amhara", "Oromia"],
        "cities": ["Addis Ababa"],
        "languages": ["am"],
        "listing": "public_directory",
        "remote": False,
        "accessibility_documented": False,
        "related": ["enws", "ewla"],
        "source": "Public organizational mandate",
    },
    {
        "id": "unhcr-newa",
        "name": "UNHCR Ethiopia, WAT & NEWA",
        "badge": "Specialized Support",
        "categories": ["protection", "legal", "shelter"],
        "org_type": "International and national specialized organizations",
        "summary": "Refugee & displaced-population pathways (UNHCR), Tigray regional shelter & protection (WAT), and women's rights initiatives (NEWA).",
        "description": "Specialized pathways for refugees and displaced women, regional protection services, and national women's rights networks.",
        "role": "Supports refugees, displaced women, and conflict-affected communities to reach protection services.",
        "services": [
            "Protection pathways for refugees and displaced women",
            "Regional shelter and protection (Tigray)",
            "Women's rights advocacy and network referrals",
        ],
        "coverage": "National & Regional",
        "regions": REGIONS,
        "cities": [],
        "languages": ["am", "en", "ti"],
        "listing": "public_directory",
        "remote": True,
        "accessibility_documented": False,
        "related": ["enws", "ewla"],
        "source": "Public organizational mandate",
    },
    {
        "id": "women-social-affairs",
        "name": "Regional Women & Social Affairs Offices",
        "badge": "Regional Mandate",
        "categories": ["protection", "economic", "rehabilitation"],
        "org_type": "Government regional bureaus",
        "summary": "Public regional offices coordinating GBV prevention, social support referrals, and women's protection services.",
        "description": "Government bureaus in each region with a mandate for women's protection and social support coordination.",
        "role": "Coordinates regional GBV response and connects survivors to social protection programmes.",
        "services": [
            "Regional GBV referral coordination",
            "Social protection and livelihood programme referrals",
        ],
        "coverage": "Regional Bureaus across Ethiopia",
        "regions": REGIONS,
        "cities": [],
        "languages": ["am", "om", "ti", "so"],
        "listing": "public_directory",
        "remote": False,
        "accessibility_documented": False,
        "related": ["enws", "police-wcpu"],
        "source": "Public organizational mandate",
    },
    {
        "id": "police-wcpu",
        "name": "Police Women & Child Protection Units",
        "badge": "Protection Services",
        "categories": ["protection"],
        "org_type": "Law enforcement specialized units",
        "summary": "Law enforcement protection units. Contacted only if and when you choose. Mela never notifies police automatically.",
        "description": "Specialized police units for crimes against women and children.",
        "role": "Receives criminal complaints and provides protection. Mela never contacts police on a survivor's behalf without her explicit, separate consent.",
        "services": [
            "Receiving criminal complaints",
            "Protection measures",
        ],
        "coverage": "Addis Ababa & Regional",
        "regions": REGIONS,
        "cities": ["Addis Ababa"],
        "languages": ["am"],
        "listing": "optional_contact",
        "remote": False,
        "accessibility_documented": False,
        "related": ["ewla", "menelik-ii"],
        "source": "Public organizational mandate",
    },
]

def _regional_institutions() -> list[dict]:
    """Regional offices and centres listed in the frontend directory (lib/institutions.ts),
    exported by scripts/sync-institutions.cjs. Each is based on the national entry it extends,
    so every institution a survivor can pick can also receive her referral."""
    import json
    from pathlib import Path

    file = Path(__file__).with_name("regional_institutions.json")
    if not file.exists():
        return []
    known = {i["id"]: i for i in INSTITUTIONS}
    extra = []
    for r in json.loads(file.read_text(encoding="utf-8")):
        base = known.get(r["base"]) if r.get("base") else None
        if r["id"] in known or base is None:
            continue
        inst = {k: v for k, v in base.items() if k not in ("contact", "verification")}
        inst.update(
            id=r["id"], name=r["name"], summary=r["summary"], description=r["description"],
            services=r["services"], coverage=r["coverage"], regions=r["regions"], cities=r["cities"],
            remote=r["remote"], related=[base["id"]], source=r["source"],
            categories=r["categories"] or base["categories"],
        )
        if r.get("languages"):
            inst["languages"] = r["languages"]
        extra.append(inst)
    return extra


INSTITUTIONS += _regional_institutions()

for _i in INSTITUTIONS:
    _i.setdefault("contact", dict(_UNCONFIRMED))
    _i.setdefault("referral_api_connected", False)
    _i.setdefault("verification", "Public mandate • Pending verification")


RIGHTS_GUIDES = [
    {
        "id": "what-is-gbv",
        "title": "What counts as gender-based violence?",
        "title_am": "ጾታን መሠረት ያደረገ ጥቃት ምንድን ነው?",
        "category": "rights",
        "summary": "GBV is any harmful act done against a person's will because of gender. It is not only physical.",
        "body": [
            "Physical: hitting, beating, any physical harm.",
            "Sexual: rape, sexual coercion, unwanted sexual contact. Marriage does not mean consent.",
            "Emotional / psychological: threats, intimidation, humiliation, controlling who you see.",
            "Economic: taking your money, stopping you from working, controlling all resources.",
            "Harmful practices: female genital mutilation (FGM) and child marriage.",
            "Digital: online harassment, stalking, sharing intimate images without consent, sextortion.",
            "Trafficking and exploitation.",
        ],
        "source": "UN Women / Bruh Enat GBV overview",
    },
    {
        "id": "your-legal-rights",
        "title": "Your rights under Ethiopian law",
        "title_am": "በኢትዮጵያ ሕግ መብቶችሽ",
        "category": "legal",
        "summary": "Ethiopian law guarantees equality and criminalizes rape, abduction, early marriage, trafficking, domestic violence and harmful practices.",
        "body": [
            "FDRE Constitution (1995), Article 35: equal rights for women, protection from harmful customs. Article 34: equal rights in marriage, during marriage and at divorce.",
            "Revised Family Code (2000): equality within marriage; discriminatory provisions removed.",
            "Criminal Code (2004): criminalizes rape, abduction, early marriage, trafficking, forced prostitution, domestic violence, child pornography and harmful traditional practices.",
            "Labour Proclamation No. 1156/2019: prohibits sexual harassment and discrimination at work.",
            "Federal Civil Servants Proclamation No. 1064/2017: addresses sexual harassment in public institutions.",
            "You can get legal information and free legal aid without reporting to police first.",
        ],
        "source": "UN Women Ethiopia legal and policy frameworks briefing",
    },
    {
        "id": "after-sexual-violence",
        "title": "After sexual violence: why the first 72 hours matter",
        "title_am": "ከወሲባዊ ጥቃት በኋላ፡ የመጀመሪያዎቹ 72 ሰዓታት ለምን አስፈላጊ ናቸው",
        "category": "healthcare",
        "summary": "Medical care within 72 hours can prevent HIV and pregnancy and treat injuries. You can get care without going to the police.",
        "body": [
            "Go to the nearest hospital or One-Stop Centre as soon as you can.",
            "Within 72 hours, medicine can help prevent HIV (PEP). Emergency contraception works best early.",
            "If you might want to report later, try not to wash or change clothes before an exam, but your health comes first.",
            "You decide whether to involve police. Medical care does not depend on it.",
        ],
        "source": "Survivor-centred clinical care principles",
    },
    {
        "id": "online-abuse",
        "title": "Online abuse: protect yourself and keep evidence",
        "title_am": "የመስመር ላይ ጥቃት፡ ራስሽን ጠብቂ፣ ማስረጃ አስቀምጪ",
        "category": "digital",
        "summary": "Screenshots with dates, links and usernames help platforms and courts act. Save them in Mela's evidence locker, not your gallery.",
        "body": [
            "Screenshot messages, profiles and posts including the date, time and URL.",
            "Upload them to your Mela evidence locker: each file gets a tamper-evident timestamp.",
            "Do not engage or negotiate with someone threatening to share images.",
            "Change passwords, turn on two-step verification, check which devices are logged in.",
            "Report the content to the platform. Sharing intimate images without consent is abuse.",
        ],
        "source": "TFGBV guidance, UN Women 2024",
    },
    {
        "id": "safety-planning",
        "title": "Making a safety plan",
        "title_am": "የደህንነት እቅድ ማውጣት",
        "category": "safety",
        "summary": "A safety plan is a personal plan for staying safer: where to go, who to call, what to take.",
        "body": [
            "Identify a safe place you could go quickly: a trusted neighbour, relative, or community leader.",
            "Agree a code word with someone you trust that means 'I need help now'.",
            "Keep copies of key documents (ID, kebele card, children's documents) and some money somewhere safe.",
            "Know the nearest health facility and One-Stop Centre.",
            "If you are in danger now, move to a safer place first.",
        ],
        "source": "Survivor-centred safety planning",
    },
]

URGENT_SAFETY = {
    "disclaimer": {
        "title": "Not an emergency response service",
        "title_am": "የአስቸኳይ ጊዜ ምላሽ አገልግሎት አይደለም",
        "body": "This Mela prototype is not monitored 24/7 and cannot dispatch emergency help. If you are in immediate danger, move to a safe location when possible and contact qualified local emergency services.",
    },
    "guidance": [
        {"icon": "door", "title": "Seek a safer physical space",
         "body": "Move to a safer room or nearby trusted neighbour's home if it is safe to do so."},
        {"icon": "medical", "title": "Urgent healthcare",
         "body": "For urgent medical care, visit the nearest public hospital or Integrated One-Stop Centre."},
        {"icon": "person", "title": "Contact a trusted person",
         "body": "Reach out to a trusted friend, family member, or community support person when safe."},
    ],
    "shared_device": {
        "title": "Shared Device & Quick Exit",
        "body": "Using Quick Exit clears temporary state and navigates to a neutral page. It cannot erase your browser history or protect against spyware or device monitoring. Consider using private browsing mode when safe.",
    },
}

INCIDENT_TYPES = [
    {"id": "physical", "label": "Physical violence", "hint": "Hitting, pushing, restraint, or physical harm."},
    {"id": "sexual", "label": "Sexual violence", "hint": "Unwanted sexual contact, assault, or coercion."},
    {"id": "emotional", "label": "Emotional or psychological violence", "hint": "Threats, intimidation, isolation, or humiliation."},
    {"id": "economic", "label": "Economic violence", "hint": "Controlling money, blocking work, or taking income."},
    {"id": "technology", "label": "Technology-facilitated violence", "hint": "Online harassment, stalking, or non-consensual sharing."},
    {"id": "harmful_practice", "label": "Harmful practices", "hint": "Early/forced marriage or other harmful traditional practices."},
    {"id": "other", "label": "Other", "hint": "Another experience you feel unsafe or harmed by."},
    {"id": "prefer_not_to_specify", "label": "Prefer not to specify", "hint": "Proceed without classifying the experience."},
]

TIMEFRAMES = [
    {"id": "last_72_hours", "label": "Within the past 72 hours", "note": "Helps prioritize time-sensitive healthcare options"},
    {"id": "last_week", "label": "Within the past week"},
    {"id": "last_month", "label": "Within the past month"},
    {"id": "longer_ago", "label": "More than a month ago"},
    {"id": "ongoing", "label": "It is ongoing"},
    {"id": "prefer_not_to_answer", "label": "Prefer not to answer"},
]

SITUATIONAL_CONTEXT = [
    {"id": "medical_counselling_no_police", "label": "Seeking confidential medical care and counselling without police involvement"},
    {"id": "legal_and_housing", "label": "Seeking legal rights information and safe housing options"},
    {"id": "financial_or_online", "label": "Experiencing financial control or online harassment"},
    {"id": "prefer_not_to_answer", "label": "Prefer not to answer"},
]

SUPPORT_NEEDS = [
    {"id": "healthcare", "label": "Healthcare", "hint": "Medical treatment, emergency care, and One-Stop Centres."},
    {"id": "legal", "label": "Legal assistance", "hint": "Legal rights information, consultation, and representation."},
    {"id": "psychosocial", "label": "Psychosocial support & counselling", "hint": "Trauma-informed counselling and emotional support."},
    {"id": "protection", "label": "Safety and protection", "hint": "Safety planning and authorized protection services."},
    {"id": "shelter", "label": "Shelter referrals", "hint": "Safe temporary accommodation coordinated by verified staff."},
    {"id": "economic", "label": "Economic & livelihood support", "hint": "Skills training, financial assistance, and livelihood programs."},
    {"id": "rehabilitation", "label": "Rehabilitation & reintegration", "hint": "Long-term recovery and community support services."},
    {"id": "not_sure", "label": "Not sure what I need", "hint": "Show general intake and guidance options."},
]

CONTACT_METHODS = [
    {"id": "track_messages", "label": "Messages in Track My Request", "note": "Safest: nothing is sent to your phone"},
    {"id": "phone_call", "label": "Phone call to a safe number"},
    {"id": "sms", "label": "SMS to a safe number"},
    {"id": "no_contact", "label": "No contact — I will check myself"},
]

# The 8-step guided report (M14-M20). Every question is optional.
REPORT_SCHEMA = {
    "principles": [
        "Every question is optional. Skip anything.",
        "Nothing is shared with any institution until you give informed consent.",
        "Mela does not require names, ID numbers, exact addresses, or perpetrator identities.",
        "Submitting a report never contacts the police automatically.",
    ],
    "steps": [
        {"id": "incident", "title": "Tell us what kind of support you may need.",
         "fields": [{"name": "incident_types", "type": "multiselect", "options": INCIDENT_TYPES}]},
        {"id": "context", "title": "Optional general context",
         "fields": [
             {"name": "region", "type": "select", "options": REGIONS, "note": "Used only to filter nearby regional institutions."},
             {"name": "when", "type": "select", "options": TIMEFRAMES},
             {"name": "situational_context", "type": "select", "options": SITUATIONAL_CONTEXT},
             {"name": "contact_method", "type": "select", "options": CONTACT_METHODS},
             {"name": "safe_contact", "type": "phone", "placeholder": "+251 9XX XXX XXX", "sensitive": True},
             {"name": "safe_times", "type": "select", "options": ["anytime", "morning", "afternoon", "evening"]},
         ]},
        {"id": "your_story", "title": "Tell us in your own way (optional)",
         "fields": [{"name": "narrative", "type": "longtext", "sensitive": True},
                    {"name": "attachments", "type": "upload", "endpoint": "POST /api/v1/me/evidence",
                     "accept": ["audio/*", "image/*", "video/*"], "max_mb": 25}]},
        {"id": "support", "title": "What kind of support would help most?",
         "fields": [{"name": "needs", "type": "multiselect", "options": SUPPORT_NEEDS}]},
        {"id": "institution", "title": "Choose receiving institution",
         "source": "GET /api/v1/directory/institutions?category=<need>&region=<region>",
         "note": "Mela never assigns an institution automatically. Each institution requires separate informed consent."},
        {"id": "review", "title": "Review your information", "source": "POST /api/v1/me/share/preview"},
        {"id": "consent", "title": "Informed Consent", "source": "POST /api/v1/me/share/preview -> consent"},
        {"id": "confirm", "title": "Referral Confirmation", "source": "POST /api/v1/me/share"},
    ],
}

NAVIGATOR_TOPICS = [
    {"id": "understanding_gbv", "label": "Understanding GBV"},
    {"id": "legal", "label": "Legal Assistance"},
    {"id": "healthcare", "label": "Healthcare"},
    {"id": "psychosocial", "label": "Counselling"},
    {"id": "protection", "label": "Protection"},
    {"id": "economic", "label": "Economic Support"},
    {"id": "digital_safety", "label": "Digital Safety"},
]

NAVIGATOR_STARTERS = [
    "Can I receive counselling without reporting to police?",
    "Where can I access legal assistance in Addis Ababa?",
    "What is economic abuse?",
    "What can I do if someone is threatening me online?",
]

WITHDRAW_REASONS = [
    {"id": "prefer_not_to_specify", "label": "Prefer not to specify"},
    {"id": "no_longer_needed", "label": "I no longer need this support"},
    {"id": "found_other_support", "label": "I found support elsewhere"},
    {"id": "not_safe_now", "label": "It is not safe for me right now"},
    {"id": "changed_mind", "label": "I changed my mind"},
]

# Fields an institution can receive, with plain-language descriptions shown at consent time.
SHAREABLE_FIELDS = {
    "category": "The type of support you asked for",
    "region": "Your broad region (not your address)",
    "preferred_language": "Your preferred language",
    "incident_types": "The type(s) of harm you selected",
    "when": "General timeframe",
    "situational_context": "Your general situation (e.g. seeking care without police)",
    "contact_method": "How you prefer to be contacted",
    "setting": "Where it happened (home, work, online...)",
    "perpetrator_relationship": "Your relationship to the person who caused harm",
    "needs": "The kinds of support you want",
    "narrative": "Your full written account",
    "safe_contact": "Your safe contact detail",
    "safe_times": "Your safe times to be contacted",
    "preferences": "Your notes and preferences",
    "risk_level": "The safety risk level from your check (not your answers)",
    "evidence_certificates": "Fingerprints and timestamps of your evidence files (not the files)",
}

# Fields shared by default for each category: the minimum necessary.
MINIMUM_FIELDS = ["category", "region", "preferred_language"]
