"""Support directory (M05 Support Directory, M08 Institution Details), partner applications,
resources (rights guides, urgent safety), languages and categories."""

import json
import secrets
from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from .. import db
from ..content import CATEGORIES, LANGUAGES, REGIONS, URGENT_SAFETY
from ..core import get_institution_row, institution_public

router = APIRouter(tags=["Directory & resources"])


def _all_institutions() -> list[dict]:
    with db.tx() as conn:
        return [institution_public(r) for r in conn.execute("SELECT * FROM institutions").fetchall()]


@router.get("/directory/filters", summary="Values for the directory filter panel")
def filters():
    insts = _all_institutions()
    cities = sorted({c for i in insts for c in i["cities"]})
    return {"regions": REGIONS, "cities": cities, "categories": CATEGORIES, "languages": LANGUAGES,
            "sort_options": [{"id": "relevance", "label": "Documented relevance"},
                             {"id": "name", "label": "Name A–Z"},
                             {"id": "availability", "label": "Available capacity first"}]}


@router.get("/directory/categories", summary="Support categories with institution counts (homepage)")
def categories():
    insts = _all_institutions()
    return [{**c, "institution_count": sum(1 for i in insts if c["id"] in i["categories"])} for c in CATEGORIES]


@router.get("/directory/institutions", summary="Search and filter institutions")
def list_institutions(
    q: str | None = Query(None, description="Search organization or service"),
    region: str | None = None,
    city: str | None = None,
    category: str | None = None,
    language: str | None = None,
    remote: bool | None = Query(None, description="Remote support options only"),
    accessible: bool | None = Query(None, description="Accessibility documented only"),
    sort: str = "relevance",
):
    items = _all_institutions()

    def match(i: dict) -> bool:
        if q:
            hay = " ".join([i["name"], i["summary"], i["description"], " ".join(i["services"]), i["badge"]]).lower()
            if not all(word in hay for word in q.lower().replace("_", " ").split()):
                return False
        if region and region not in i["regions"]:
            return False
        if city and i["cities"] and city not in i["cities"]:
            return False
        if category and category not in i["categories"]:
            return False
        if language and language not in i["languages"]:
            return False
        if remote and not i["remote"]:
            return False
        if accessible and not i["accessibility_documented"]:
            return False
        return True

    items = [i for i in items if match(i)]
    order = {"available": 0, "limited": 1, "unknown": 2, "full": 3}
    if sort == "name":
        items.sort(key=lambda i: i["name"])
    elif sort == "availability":
        items.sort(key=lambda i: order.get(i["capacity"]["status"], 2))
    else:
        items.sort(key=lambda i: (i["listing"] != "public_directory", order.get(i["capacity"]["status"], 2)))
    return {"count": len(items), "items": items}


@router.get("/directory/institutions/{institution_id}", summary="Institution details + related institutions")
def institution_detail(institution_id: str):
    with db.tx() as conn:
        inst = institution_public(get_institution_row(conn, institution_id))
        related = []
        for rid in inst.get("related", []):
            r = conn.execute("SELECT * FROM institutions WHERE id=?", (rid,)).fetchone()
            if r:
                d = institution_public(r)
                related.append({"id": d["id"], "name": d["name"], "badge": d["badge"]})
    inst["related_institutions"] = related
    inst["referral_process"] = (
        f"You may contact {inst['name'].split('(')[-1].rstrip(')') if '(' in inst['name'] else inst['name']} "
        "independently without submitting any report through Mela. Where referral submission is supported, "
        "Mela initiates it only after your explicit informed consent, and only with the information you choose."
    )
    return inst


class PartnerApplication(BaseModel):
    """M05A: Apply as a Supporting Organization."""
    organization_name: str = Field(..., min_length=2, max_length=200)
    primary_category: Literal["healthcare", "legal", "psychosocial", "protection", "shelter", "economic", "rehabilitation", "remote"]
    city_region: str = Field(..., max_length=120, description="e.g. Addis Ababa (Bole Sub-city)")
    region: str | None = Field(None, max_length=80)
    registration_number: str = Field(..., max_length=100, description="Registration / CSO license no.")
    contact_phone: str = Field(..., max_length=40)
    official_email: str = Field(..., max_length=200)
    languages: list[str] = []
    services_description: str = Field(..., min_length=10, max_length=2000)


@router.post("/partners/applications", status_code=201, summary="M05A: apply to join the verified directory")
def apply_partner(app: PartnerApplication):
    if "@" not in app.official_email:
        raise HTTPException(422, "Enter a valid official email")
    app_id = f"ORG-{db.now().year}-{secrets.randbelow(900) + 100}"
    with db.tx() as conn:
        while conn.execute("SELECT 1 FROM partner_applications WHERE id=?", (app_id,)).fetchone():
            app_id = f"ORG-{db.now().year}-{secrets.randbelow(9000) + 1000}"
        conn.execute("INSERT INTO partner_applications (id, data, created_at) VALUES (?,?,?)",
                     (app_id, app.model_dump_json(), db.iso()))
    return {"application_id": app_id, "status": "pending_review",
            "message": "Applications are reviewed by Mela admins before listing."}


@router.get("/resources", summary="Published resources: guides and hotlines")
def resources(type: str | None = None):
    with db.tx() as conn:
        rows = conn.execute("SELECT * FROM resources WHERE visibility='published' ORDER BY created_at").fetchall()
    return [json.loads(r["data"]) | {"type": r["type"]} for r in rows if not type or r["type"] == type]


@router.get("/resources/guides", summary="Rights and safety guides")
def guides(category: str | None = None):
    return [g for g in resources("guide") if not category or g.get("category") == category]


@router.get("/resources/guides/{guide_id}")
def guide(guide_id: str):
    for g in resources():
        if g["id"] == guide_id:
            return g
    raise HTTPException(404, "Guide not found")


@router.get("/resources/urgent-safety", summary="Urgent Safety Information page content (M30)")
def urgent_safety():
    return URGENT_SAFETY


@router.get("/languages", summary="Language selection (M04)")
def languages():
    return LANGUAGES


@router.get("/platform/stats", summary="Small public numbers for the homepage")
def platform_stats():
    with db.tx() as conn:
        n_inst = conn.execute("SELECT COUNT(*) FROM institutions").fetchone()[0]
        regions = set()
        for r in conn.execute("SELECT data FROM institutions"):
            regions.update(json.loads(r["data"])["regions"])
    return {"institutions": n_inst, "regions_covered": len(regions), "account_required": False}
