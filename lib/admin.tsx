"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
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
  sample?: boolean;
};

export type NewApplication = Pick<Application, "name" | "category" | "city" | "phone" | "email" | "license" | "languages" | "services">;

const day = (d: number, m = 11) => new Date(2026, m, d, 9, 0).getTime();

// Sample applications use reserved ".example" domains and placeholder numbers so no real
// organization's contact details are invented.
const seedApplications: Application[] = [
  { id: "ORG-2026-041", name: "Selam Women's Legal Aid", category: "Legal Aid & Advocacy", city: "Addis Ababa (Bole Sub-city)", phone: "+251 11 000 0041", email: "contact@selam-legal-aid.example", license: "CSO-ET-00041", languages: "Amharic, English, Afaan Oromo", services: "Provides free, confidential legal consultation, court accompaniment, and protective order assistance for survivors in Addis Ababa. Walk-in and referral-based appointments are available Monday through Saturday.", submittedAt: day(4), status: "pending", sample: true },
  { id: "ORG-2026-040", name: "Hope & Healing Counselling Centre", category: "Psychosocial Counselling", city: "Hawassa", phone: "+251 46 000 0040", email: "intake@hope-healing.example", license: "CSO-ET-00040", languages: "Amharic, Sidaamu Afoo", services: "Trauma-informed individual and group counselling for women and girls, with evening sessions twice a week.", submittedAt: day(3), status: "pending", sample: true },
  { id: "ORG-2026-039", name: "Addis Safe Haven Shelter", category: "Safe Shelter", city: "Addis Ababa", phone: "+251 11 000 0039", email: "care@addis-safe-haven.example", license: "CSO-ET-00039", languages: "Amharic, English", services: "Short-term confidential shelter with case management, psychosocial support, and referral to legal and medical services. Location shared only after intake.", submittedAt: day(2), status: "pending", sample: true },
  { id: "ORG-2026-018", name: "Menelik II Hospital One-Stop Centre", category: "Healthcare / One-Stop Centre", city: "Addis Ababa", phone: "", email: "", license: "Public institution", languages: "Amharic, English", services: "Integrated GBV medical treatment, emergency healthcare, and coordinated survivor support.", submittedAt: day(18, 10), status: "approved", decidedAt: day(19, 10), directorySlug: "menelik-ii" },
  { id: "ORG-2026-010", name: "Ethiopian Women Lawyers Association", category: "Legal Aid & Advocacy", city: "Addis Ababa & Regional", phone: "", email: "", license: "Documented public mandate", languages: "Amharic, English", services: "Legal aid, rights advocacy, and legal consultation for women and survivors of gender-based violence.", submittedAt: day(10, 10), status: "approved", decidedAt: day(12, 10), directorySlug: "ewla" },
];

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
    slug: `partner-${a.id}`,
    name: a.name,
    category: m.category,
    listing: "Public Directory",
    summary: a.services.length > 160 ? `${a.services.slice(0, 157)}…` : a.services,
    description: a.services,
    coverage: a.city,
    region: a.city.split(" (")[0],
    city: a.city.split(" (")[0],
    status: "Verified partner • Contact details provided by the organization",
    orgType: `${m.short} partner organization`,
    orgTypeDetail: "Joined the Mela directory through the partner application and admin review process.",
    services: a.services.split(/(?<=\.)\s+/).filter(Boolean).slice(0, 4),
    referral: `You may contact ${a.name} directly using the details provided. Direct referral submission through Mela is not yet connected for new partners in this preview.`,
    contact,
    related: [],
    supports: m.supports,
  };
}

/* ---------------- Public resources ---------------- */

export const resourceTypes = ["Hotline", "Guide", "Service", "Digital Safety"] as const;
export type ResourceType = (typeof resourceTypes)[number];
export type Resource = { id: number; title: string; type: ResourceType; description: string; visible: boolean };

const seedResources: Resource[] = [
  { id: 1, title: "National GBV & Child Helpline (7711)", type: "Hotline", description: "24/7 toll-free crisis support", visible: true },
  { id: 2, title: "Safety Planning Checklist", type: "Guide", description: "Practical steps for immediate personal safety", visible: true },
  { id: 3, title: "Medical & Forensic Care Timeline", type: "Guide", description: "72-hour window information for One-Stop Centres", visible: true },
];

/* ---------------- Store ---------------- */

/** Preview-only credentials. There is no real authentication without a backend. */
export const PREVIEW_ADMIN = { email: "admin@mela-support.org", password: "mela-preview" };

type Store = {
  signedIn: boolean;
  signIn: (email: string, password: string) => boolean;
  signOut: () => void;
  applications: Application[];
  apply: (a: NewApplication) => Application;
  decide: (id: string, status: PartnerStatus, note?: string) => void;
  approvedPartners: Institution[];
  resources: Resource[];
  addResource: (r: Omit<Resource, "id" | "visible">) => void;
  toggleResource: (id: number) => void;
};

const Ctx = createContext<Store | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(false);
  const [applications, setApplications] = useState(seedApplications);
  const [resources, setResources] = useState(seedResources);

  const signIn = useCallback((email: string, password: string) => {
    const ok = email.trim().toLowerCase() === PREVIEW_ADMIN.email && password === PREVIEW_ADMIN.password;
    setSignedIn(ok);
    return ok;
  }, []);

  const nextNumber = useRef(Math.max(...seedApplications.map((x) => Number(x.id.slice(-3)))) + 1);
  const apply = useCallback((a: NewApplication) => {
    const created: Application = {
      ...a,
      id: `ORG-${new Date().getFullYear()}-${String(nextNumber.current++).padStart(3, "0")}`,
      submittedAt: Date.now(),
      status: "pending",
    };
    setApplications((all) => [created, ...all]);
    return created;
  }, []);

  const decide = useCallback((id: string, status: PartnerStatus, note?: string) => {
    const now = Date.now();
    setApplications((all) => all.map((a) => (a.id === id ? { ...a, status, note: note?.trim() || a.note, decidedAt: status === "pending" ? undefined : now } : a)));
  }, []);

  const addResource = useCallback((r: Omit<Resource, "id" | "visible">) => {
    setResources((all) => [...all, { ...r, id: Math.max(0, ...all.map((x) => x.id)) + 1, visible: true }]);
  }, []);

  const toggleResource = useCallback((id: number) => {
    setResources((all) => all.map((r) => (r.id === id ? { ...r, visible: !r.visible } : r)));
  }, []);

  const value = useMemo<Store>(
    () => ({
      signedIn,
      signIn,
      signOut: () => setSignedIn(false),
      applications,
      apply,
      decide,
      approvedPartners: applications.filter((a) => a.status === "approved" && !a.directorySlug).map(partnerToInstitution),
      resources,
      addResource,
      toggleResource,
    }),
    [signedIn, signIn, applications, apply, decide, resources, addResource, toggleResource],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdmin() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}
