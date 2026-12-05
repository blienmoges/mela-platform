"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, ApiError } from "./api";
import type { Category, Institution, SupportId } from "./institutions";

/* ---------------- Partner applications ---------------- */

export const partnerCategories = [
  "Healthcare / One-Stop Centre",
  "Legal Aid & Advocacy",
  "Psychosocial Counselling",
  "Safe Shelter",
  "Economic Empowerment",
  "Protection Services",
] as const;
export type PartnerCategory = (typeof partnerCategories)[number];

const categoryMap: Record<PartnerCategory, { short: string; category: Category; supports: SupportId[] }> = {
  "Healthcare / One-Stop Centre": { short: "Healthcare", category: "Healthcare", supports: ["healthcare", "psychosocial"] },
  "Legal Aid & Advocacy": { short: "Legal Aid", category: "Legal Aid", supports: ["legal"] },
  "Psychosocial Counselling": { short: "Counselling", category: "Specialized Support", supports: ["psychosocial"] },
  "Safe Shelter": { short: "Safe Shelter", category: "Shelter & Protection", supports: ["shelter", "safety"] },
  "Economic Empowerment": { short: "Economic Support", category: "Specialized Support", supports: ["economic", "rehab"] },
  "Protection Services": { short: "Protection", category: "Protection Services", supports: ["safety"] },
};
export const shortCategory = (c: PartnerCategory) => categoryMap[c].short;

export type PartnerStatus = "pending" | "approved" | "declined";

export type Application = {
  id: string;
  name: string;
  category: PartnerCategory;
  city: string;
  region: string;
  phone: string;
  email: string;
  license: string;
  languages: string;
  services: string;
  submittedAt: number;
  status: PartnerStatus;
  note?: string;
  decidedAt?: number;
  /** Set for organizations already documented in the built-in directory. */
  directorySlug?: string;
  /** Set once approved: the id the organization is published under in the Support Directory. */
  institutionId?: string;
  sample?: boolean;
};

export type NewApplication = Pick<Application, "name" | "category" | "city" | "region" | "phone" | "email" | "license" | "languages" | "services">;

/* Frontend category labels <-> backend category ids */
const categoryToApi: Record<PartnerCategory, string> = {
  "Healthcare / One-Stop Centre": "healthcare",
  "Legal Aid & Advocacy": "legal",
  "Psychosocial Counselling": "psychosocial",
  "Safe Shelter": "shelter",
  "Economic Empowerment": "economic",
  "Protection Services": "protection",
};
const categoryFromApi = (id: string): PartnerCategory =>
  (Object.entries(categoryToApi).find(([, v]) => v === id)?.[0] as PartnerCategory) ??
  (id === "rehabilitation" ? "Economic Empowerment" : "Protection Services");

/** An approved application, shaped like a directory institution. */
export function partnerToInstitution(a: Application): Institution {
  const m = categoryMap[a.category];
  const contact = [
    { label: "Geographic coverage", value: a.city },
    { label: "Telephone / Hotline", value: a.phone || "Not provided" },
    { label: "Official email", value: a.email || "Not provided" },
    { label: "Supported languages", value: a.languages || "Not provided" },
    { label: "Registration / License", value: a.license || "Not provided" },
    { label: "Source & verification", value: "Partner application • Approved by Mela admin" },
  ];
  return {
    slug: `partner-${a.institutionId ?? a.id}`,
    name: a.name,
    category: m.category,
    listing: "Public Directory",
    summary: a.services.length > 160 ? `${a.services.slice(0, 157)}…` : a.services,
    description: a.services,
    coverage: a.city,
    region: a.region || "Region not specified",
    regions: a.region ? [a.region] : [],
    city: a.city.split(" (")[0],
    languages: a.languages.split(/[,;]/).map((language) => language.trim()).filter(Boolean),
    status: "Verified partner • Contact details provided by the organization",
    orgType: `${m.short} partner organization`,
    orgTypeDetail: "Joined the Mela directory through the partner application and admin review process.",
    services: a.services.split(/(?<=\.)\s+/).filter(Boolean).slice(0, 4),
    referral: `You may contact ${a.name} directly using the details provided. ${a.name} was verified by a Mela admin before being listed.`,
    contact,
    related: [],
    supports: m.supports,
  };
}

/* ---------------- Public resources ---------------- */

export const resourceTypes = ["Hotline", "Guide", "Service", "Digital Safety"] as const;
export type ResourceType = (typeof resourceTypes)[number];
export type Resource = { id: string; title: string; type: ResourceType; description: string; visible: boolean };

const typeToApi: Record<ResourceType, string> = { Hotline: "hotline", Guide: "guide", Service: "service", "Digital Safety": "digital_safety" };
const typeFromApi = (t: string): ResourceType =>
  (Object.entries(typeToApi).find(([, v]) => v === t)?.[0] as ResourceType) ?? "Guide";

/* ---------------- Backend mapping ---------------- */

type ApiApplication = {
  application_id: string | null;
  status: string;
  submitted_at: string | null;
  internal_note?: string | null;
  institution_id?: string | null;
  organization_name: string;
  primary_category: string;
  city_region: string;
  region?: string;
  contact_phone?: string;
  official_email?: string;
  registration_number?: string;
  languages?: string[];
  services_description?: string;
  source?: string;
};

function fromApiApplication(a: ApiApplication): Application {
  const seeded = !a.application_id;
  return {
    id: a.application_id ?? `DIR-${a.institution_id}`,
    name: a.organization_name,
    category: categoryFromApi(a.primary_category),
    city: a.city_region,
    region: a.region ?? "",
    phone: a.contact_phone ?? "",
    email: a.official_email ?? "",
    license: a.registration_number ?? (seeded ? "Documented public mandate" : ""),
    languages: (a.languages ?? []).join(", "),
    services: a.services_description ?? (seeded ? "Listed in the verified Mela Support Directory." : ""),
    submittedAt: a.submitted_at ? Date.parse(a.submitted_at) : 0,
    status: a.status === "approved" ? "approved" : a.status === "declined" ? "declined" : "pending",
    note: a.internal_note ?? undefined,
    directorySlug: seeded ? a.institution_id ?? undefined : undefined,
    institutionId: a.institution_id ?? undefined,
  };
}

type ApiInstitution = {
  id: string; name: string; categories: string[]; summary: string; description: string; coverage: string;
  regions?: string[]; cities?: string[]; languages?: string[]; source?: string; contact?: Record<string, string>;
};

function partnerFromDirectory(i: ApiInstitution): Institution {
  return partnerToInstitution({
    id: i.id, institutionId: i.id, name: i.name, category: categoryFromApi(i.categories[0]),
    city: i.cities?.[0] ?? i.coverage, region: i.regions?.[0] ?? "",
    phone: i.contact?.telephone_hotline ?? "", email: i.contact?.website_email ?? "", license: "Verified by Mela admin",
    languages: (i.languages ?? []).join(", "), services: i.description, submittedAt: 0, status: "approved",
  });
}

/* ---------------- Store ---------------- */

/** Demo console account (the backend seeds it from MELA_ADMIN_EMAIL / MELA_ADMIN_PASSWORD). */
export const PREVIEW_ADMIN = { email: "admin@mela-support.org", password: "mela-demo-2026" };

type Store = {
  signedIn: boolean;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => void;
  applications: Application[];
  apply: (a: NewApplication) => Promise<Application>;
  decide: (id: string, status: PartnerStatus, note?: string) => Promise<void>;
  approvedPartners: Institution[];
  resources: Resource[];
  addResource: (r: Omit<Resource, "id" | "visible">) => Promise<void>;
  toggleResource: (id: string) => Promise<void>;
};

const Ctx = createContext<Store | null>(null);
const SESSION_KEY = "mela-admin-session";

export function AdminProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<string | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [approvedPartners, setApprovedPartners] = useState<Institution[]>([]);

  // Admin session lives only for this browser tab.
  useEffect(() => {
    const s = sessionStorage.getItem(SESSION_KEY);
    if (s) setSession(s);
  }, []);

  const auth = useCallback((token: string | null) => (token ? { Authorization: `Bearer ${token}` } : undefined), []);

  const loadPublic = useCallback(async () => {
    try {
      const [res, dir] = await Promise.all([
        api<{ id: string; title: string; summary?: string; type: string }[]>("/resources"),
        api<{ items: ApiInstitution[] }>("/directory/institutions?limit=100"),
      ]);
      setApprovedPartners(dir.items.filter((i) => i.source === "Verified partner application").map(partnerFromDirectory));
      return res;
    } catch {
      return null;
    }
  }, []);

  const loadAll = useCallback(async (token: string | null) => {
    const pub = await loadPublic();
    if (!token) {
      if (pub) setResources(pub.map((r) => ({ id: r.id, title: r.title, type: typeFromApi(r.type), description: r.summary ?? "", visible: true })));
      return;
    }
    try {
      const [partners, res] = await Promise.all([
        api<{ items: ApiApplication[] }>("/admin/partners", { headers: auth(token) }),
        api<{ id: string; title: string; type: string; description: string; visibility: string }[]>("/admin/resources", { headers: auth(token) }),
      ]);
      setApplications(partners.items.map(fromApiApplication));
      setResources(res.map((r) => ({ id: r.id, title: r.title, type: typeFromApi(r.type), description: r.description, visible: r.visibility === "published" })));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        sessionStorage.removeItem(SESSION_KEY);
        setSession(null);
      }
    }
  }, [auth, loadPublic]);

  useEffect(() => {
    loadAll(session);
  }, [session, loadAll]);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const r = await api<{ session_token: string }>("/admin/login", { json: { email: email.trim().toLowerCase(), password } });
      sessionStorage.setItem(SESSION_KEY, r.session_token);
      setSession(r.session_token);
      return true;
    } catch {
      return false;
    }
  }, []);

  const signOut = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setApplications([]);
  }, []);

  const apply = useCallback(async (a: NewApplication) => {
    const r = await api<{ application_id: string }>("/partners/applications", {
      json: {
        organization_name: a.name, primary_category: categoryToApi[a.category], city_region: a.city, region: a.region,
        registration_number: a.license, contact_phone: a.phone, official_email: a.email,
        languages: a.languages.split(",").map((l) => l.trim()).filter(Boolean), services_description: a.services,
      },
    });
    const created: Application = { ...a, id: r.application_id, submittedAt: Date.now(), status: "pending" };
    if (session) loadAll(session);
    return created;
  }, [session, loadAll]);

  const decide = useCallback(async (id: string, status: PartnerStatus, note?: string) => {
    const action = status === "approved" ? "approve" : status === "declined" ? "decline" : "hold";
    await api(`/admin/partners/${encodeURIComponent(id)}/${action}`, { json: { internal_note: note?.trim() || null }, headers: auth(session) });
    await loadAll(session);
  }, [auth, session, loadAll]);

  const addResource = useCallback(async (r: Omit<Resource, "id" | "visible">) => {
    await api("/admin/resources", { json: { title: r.title, type: typeToApi[r.type], description: r.description }, headers: auth(session) });
    await loadAll(session);
  }, [auth, session, loadAll]);

  const toggleResource = useCallback(async (id: string) => {
    const cur = resources.find((x) => x.id === id);
    if (!cur) return;
    await api(`/admin/resources/${encodeURIComponent(id)}`, { method: "PATCH", json: { visibility: cur.visible ? "hidden" : "published" }, headers: auth(session) });
    await loadAll(session);
  }, [auth, session, resources, loadAll]);

  const value = useMemo<Store>(
    () => ({
      signedIn: !!session, signIn, signOut, applications, apply, decide, approvedPartners,
      // Signed-in admins see hidden resources too; public pages filter on `visible`.
      resources, addResource, toggleResource,
    }),
    [session, signIn, signOut, applications, apply, decide, approvedPartners, resources, addResource, toggleResource],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdmin() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}
