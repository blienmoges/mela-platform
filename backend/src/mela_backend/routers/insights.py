"""Anonymised insights for coordinators, UN Women and policymakers.

Answers the "lack of data" gap without exposing anyone: only aggregates, and any group
smaller than K (default 5) is suppressed so no individual can be singled out.
Also shows referral system health: response times, overdue referrals, unmet demand.
"""

import json
from collections import Counter
from statistics import median

from fastapi import APIRouter

from .. import db
from ..config import settings

router = APIRouter(prefix="/insights", tags=["Anonymised insights"])


def _suppress(counter: Counter) -> dict:
    k = settings.k_anonymity
    out = {}
    hidden = 0
    for key, n in counter.most_common():
        if n >= k:
            out[str(key)] = n
        else:
            hidden += n
    if hidden:
        out["other (suppressed, <k)"] = hidden if hidden >= k else f"<{k}"
    return out


@router.get("/summary", summary="Aggregate, k-anonymised statistics")
def summary():
    with db.tx() as conn:
        cases = conn.execute("SELECT kind, category, region, language, risk_level, channel, created_day FROM cases").fetchall()
        refs = conn.execute("SELECT status, category, region, created_at, acknowledged_at, overdue, revoked_at, outcome FROM referrals").fetchall()
        full = conn.execute("SELECT COUNT(*) FROM institutions WHERE capacity_status='full'").fetchone()[0]

    ack_hours = [
        (db.parse(r["acknowledged_at"]) - db.parse(r["created_at"])).total_seconds() / 3600
        for r in refs if r["acknowledged_at"]
    ]
    funnel = Counter(r["status"] for r in refs if not r["revoked_at"])
    k = settings.k_anonymity
    total_refs = len(refs)
    return {
        "k_anonymity": k,
        "totals": {"cases": len(cases) if len(cases) >= k else f"<{k}",
                   "referrals": total_refs if total_refs >= k else f"<{k}"},
        "cases_by_region": _suppress(Counter(c["region"] or "not given" for c in cases)),
        "cases_by_need": _suppress(Counter(c["category"] or "not given" for c in cases)),
        "cases_by_channel": _suppress(Counter(c["channel"] for c in cases)),
        "cases_by_risk_level": _suppress(Counter(c["risk_level"] or "not assessed" for c in cases)),
        "report_vs_assistance": _suppress(Counter(c["kind"] for c in cases)),
        "referral_funnel": _suppress(funnel),
        "referral_health": {
            "median_hours_to_acknowledge": round(median(ack_hours), 1) if len(ack_hours) >= k else None,
            "overdue_referrals": sum(r["overdue"] for r in refs),
            "consent_withdrawn": sum(1 for r in refs if r["revoked_at"]),
            "institutions_reporting_full": full,
        },
        # Her own answer to "Did you get the help you needed?": shows where referrals do not turn into real help.
        "help_received": _suppress(Counter(r["outcome"] for r in refs if r["outcome"])),
        "help_not_received_by_need": _suppress(Counter((r["category"] or "not given").split(",")[0]
                                                      for r in refs if r["outcome"] in ("no", "partly"))),
        "privacy": "No names, contacts, narratives or exact dates are used. Groups smaller than k are suppressed.",
    }


@router.get("/service-gaps", summary="Where demand meets no available service: region x need")
def service_gaps():
    with db.tx() as conn:
        cases = conn.execute("SELECT category, region FROM cases WHERE category IS NOT NULL AND region IS NOT NULL").fetchall()
        insts = conn.execute("SELECT data, capacity_status FROM institutions").fetchall()
    supply = Counter()
    for i in insts:
        d = json.loads(i["data"])
        if i["capacity_status"] == "full":
            continue
        for reg in d["regions"]:
            for cat in d["categories"]:
                supply[(reg, cat)] += 1
    demand = Counter((c["region"], c["category"]) for c in cases)
    k = settings.k_anonymity
    gaps = [{"region": r, "need": c, "requests": n, "available_services": supply.get((r, c), 0)}
            for (r, c), n in demand.items() if n >= k]
    gaps.sort(key=lambda g: (g["available_services"], -g["requests"]))
    return {"gaps": gaps, "k_anonymity": k}
