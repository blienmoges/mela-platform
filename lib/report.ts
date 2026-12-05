import { institutions, type Institution, type SupportId } from "./institutions";

export const guidedSteps = ["Incident", "Context", "Your Story", "Support", "Institution", "Review", "Consent", "Confirm"];

export const incidentTypes = [
  { id: "physical", title: "Physical violence", text: "Hitting, pushing, restraint, or physical harm." },
  { id: "sexual", title: "Sexual violence", text: "Unwanted sexual contact, assault, or coercion." },
  { id: "emotional", title: "Emotional or psychological violence", text: "Threats, intimidation, isolation, or humiliation." },
  { id: "economic", title: "Economic violence", text: "Controlling money, blocking work, or taking income." },
  { id: "tech", title: "Technology-facilitated violence", text: "Online harassment, stalking, or non-consensual sharing." },
  { id: "harmful", title: "Harmful practices", text: "Early/forced marriage or other harmful traditional practices." },
  { id: "other", title: "Other", text: "Another experience you feel unsafe or harmed by." },
  { id: "unspecified", title: "Prefer not to specify", text: "Proceed without classifying the experience." },
];

export const supportOptions: { id: SupportId; title: string; text: string }[] = [
  { id: "healthcare", title: "Healthcare", text: "Medical treatment, emergency care, and One-Stop Centres." },
  { id: "legal", title: "Legal assistance", text: "Legal rights information, consultation, and representation." },
  { id: "psychosocial", title: "Psychosocial support & counselling", text: "Trauma-informed counselling and emotional support." },
  { id: "safety", title: "Safety and protection", text: "Safety planning and authorized protection services." },
  { id: "shelter", title: "Shelter referrals", text: "Safe temporary accommodation coordinated by verified staff." },
  { id: "economic", title: "Economic & livelihood support", text: "Skills training, financial assistance, and livelihood programs." },
  { id: "rehab", title: "Rehabilitation & reintegration", text: "Long-term recovery and community support services." },
  { id: "unsure", title: "Not sure what I need", text: "Show general intake and guidance options." },
];

export const shortSupport: Record<SupportId, string> = {
  healthcare: "Healthcare",
  legal: "Legal assistance",
  psychosocial: "Counselling",
  safety: "Protection",
  shelter: "Shelter",
  economic: "Economic support",
  rehab: "Rehabilitation",
  unsure: "General guidance",
};

export const supportTitle = (id: SupportId) => supportOptions.find((s) => s.id === id)?.title ?? id;

/** Requested-assistance presets for the Quick Report workspace. */
export const assistancePresets: { label: string; supports: SupportId[] }[] = [
  { label: "Not sure yet", supports: [] },
  { label: "Healthcare & Psychosocial Counselling", supports: ["healthcare", "psychosocial"] },
  { label: "Healthcare", supports: ["healthcare"] },
  { label: "Psychosocial Counselling", supports: ["psychosocial"] },
  { label: "Legal Assistance", supports: ["legal"] },
  { label: "Shelter & Protection", supports: ["shelter", "safety"] },
  { label: "Economic & Livelihood Support", supports: ["economic"] },
];

export const regions = ["Prefer not to say", "Addis Ababa", "Amhara", "Oromia", "Tigray", "Sidama", "SNNPR", "Somali", "Afar", "Other"];
export const timeframes = ["Prefer not to answer", "Within the past 72 hours", "Within the past month", "More than a month ago", "Ongoing"];
export const situations = [
  "Seeking confidential medical care and counselling without police involvement",
  "Seeking legal rights information and safe housing options",
  "Experiencing financial control or online harassment",
  "Prefer not to answer",
];
export const contactMethods = ["Messages in Track My Request", "Phone call", "No contact — I will check myself"];
export const contactTimes = ["Anytime", "Morning", "Afternoon", "Evening"];

/** Institutions ranked by how many of the requested support areas they cover. */
export function matchInstitutions(supports: SupportId[]): { matches: Institution[]; others: Institution[] } {
  const wanted = supports.filter((s) => s !== "unsure");
  if (wanted.length === 0) return { matches: institutions, others: [] };
  const score = (i: Institution) => wanted.filter((s) => i.supports.includes(s)).length;
  const matches = institutions.filter((i) => score(i) > 0).sort((a, b) => score(b) - score(a));
  return { matches, others: institutions.filter((i) => score(i) === 0) };
}

/** Requested needs this institution does not cover, plus one institution that covers each. */
export function uncoveredNeeds(inst: Institution, supports: SupportId[]) {
  return supports
    .filter((s) => s !== "unsure" && !inst.supports.includes(s))
    .map((s) => ({ need: s, alternative: institutions.find((i) => i.supports.includes(s)) }));
}

export function makeToken() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const s = Array.from(bytes, (b) => chars[b % chars.length]).join("");
  return `MELA-${s.slice(0, 4)}-${s.slice(4)}`;
}

export const formatSize = (b: number) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
export const formatDuration = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

/* ---------------- Who hurt her: never route a report to the abuser's own institution ---------------- */

/** Same ids as the backend (GET /api/v1/reports/relationships). */
export const perpetratorRelationships = [
  { id: "partner", title: "Husband, partner or ex-partner" },
  { id: "family", title: "Family member" },
  { id: "workplace", title: "Someone at work (boss or co-worker)" },
  { id: "school", title: "Someone at school (teacher or student)" },
  { id: "police_official", title: "Police officer, soldier or government official" },
  { id: "online", title: "Someone online" },
  { id: "stranger", title: "A stranger" },
  { id: "prefer_not_to_say", title: "Prefer not to say" },
] as const;

/** Relationships where the person may work at, or have influence over, an institution in the directory. */
export const institutionalRelationships = new Set(["workplace", "school", "police_official", "family", "partner"]);

/**
 * Institutions her report must never go to, with the reason shown to her.
 * The backend enforces the same rule, so it holds even if this screen is bypassed.
 */
export function blockedInstitutions(relationship: string, avoid: string[]): Map<string, string> {
  const blocked = new Map<string, string>();
  for (const slug of avoid) blocked.set(slug, "You said the person who hurt you is connected to this place.");
  if (relationship === "police_official") {
    for (const i of institutions) if (i.listing === "Optional Contact" && !blocked.has(i.slug)) blocked.set(i.slug, "You said the person who hurt you is police or an official.");
  }
  return blocked;
}
