/**
 * Helper Portal: the side used by lawyers, health workers, police units, shelters and counsellors.
 *
 * An institution signs in with its institution key (institution id + API secret + private key).
 * The private key decrypts only the referrals survivors chose to send to that institution. It is
 * kept in this browser tab only (sessionStorage) and cleared on sign-out. In production each
 * institution generates its own key pair and Mela never holds the private half.
 */
import { api } from "./api";

export type HelperSession = { institutionId: string; secret: string; privateKey: string };
const KEY = "mela-helper-session";

export function loadSession(): HelperSession | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as HelperSession) : null;
  } catch {
    return null;
  }
}
export const saveSession = (s: HelperSession) => sessionStorage.setItem(KEY, JSON.stringify(s));
export const clearSession = () => sessionStorage.removeItem(KEY);

/** Call a /provider endpoint as this institution. */
export function helperApi<T>(s: HelperSession, path: string, opts: { method?: string; json?: unknown; decrypt?: boolean } = {}) {
  const headers: Record<string, string> = { "X-Institution-Id": s.institutionId, "X-Institution-Secret": s.secret };
  if (opts.decrypt) headers["X-Institution-Private-Key"] = s.privateKey;
  return api<T>(`/provider${path}`, { method: opts.method, json: opts.json, headers });
}

/** Download an attachment she authorized, decrypted with the institution's key. */
export async function helperAttachment(s: HelperSession, referralId: string, evidenceId: string) {
  const res = await fetch(`/api/v1/provider/referrals/${referralId}/attachments/${evidenceId}`, {
    headers: { "X-Institution-Id": s.institutionId, "X-Institution-Secret": s.secret, "X-Institution-Private-Key": s.privateKey },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.blob();
}

export type InboxItem = {
  referral_id: string;
  reference: string;
  status: string;
  category: string | null;
  region: string | null;
  created_at: string;
  overdue: boolean;
  safety_alert: boolean;
  shared_fields: string[];
};

export type OpenedReferral = {
  referral_id: string;
  safety_alert: string | null;
  shared_by_survivor: Record<string, unknown> & { attachments?: { evidence_id: string; mime?: string; filename?: string }[] };
  handling_rules: string[];
};

export type ThreadItem = {
  id: number;
  sender: "institution" | "survivor";
  kind: string;
  at: string;
  text?: string;
  data?: Record<string, string>;
  content?: Record<string, string> | string;
};

export const statusLabels: Record<string, string> = {
  sent: "New",
  accepted: "Accepted",
  appointment_being_arranged: "Appointment being arranged",
  appointment_confirmed: "Appointment confirmed",
  follow_up: "Follow-up",
  closed: "Closed",
  declined: "Declined",
};

/** Plain-language labels for the fields a survivor may share. */
export const fieldLabels: Record<string, string> = {
  incident_types: "Type of harm",
  region: "Region",
  when: "When",
  situational_context: "Situation",
  narrative: "In her words",
  needs: "Support she asked for",
  preferred_language: "Preferred language",
  contact_method: "How to contact her",
  safe_contact: "Safe contact",
  safe_times: "Safe times to contact",
  preferences: "Her preferences",
  perpetrator_relationship: "Who hurt her",
  category: "Support requested",
  note: "Her note",
};

export const valueLabels: Record<string, string> = {
  physical: "Physical", sexual: "Sexual", psychological: "Emotional / psychological", economic: "Economic",
  technology: "Online / technology", harmful_practice: "Harmful practice", prefer_not_to_specify: "Not specified",
  last_72_hours: "Within the past 72 hours", last_month: "Within the past month", longer_ago: "More than a month ago",
  ongoing: "Ongoing", prefer_not_to_answer: "Prefer not to answer",
  healthcare: "Healthcare", legal: "Legal aid", psychosocial: "Counselling", protection: "Protection", shelter: "Shelter",
  rehabilitation: "Rehabilitation", not_sure: "Not sure yet",
  track_messages: "Messages in Track (no calls)", phone_call: "Phone call", sms: "SMS", no_contact: "No contact — she will check herself",
  am: "Amharic", en: "English", om: "Afaan Oromoo", ti: "Tigrinya", so: "Somali",
  partner: "Partner or ex-partner", family: "Family member", workplace: "Someone at work", school: "Someone at school",
  police_official: "Police or official", online: "Someone online", stranger: "A stranger", prefer_not_to_say: "Prefer not to say",
  anytime: "Anytime", morning: "Morning", afternoon: "Afternoon", evening: "Evening",
};

export function showValue(v: unknown): string {
  if (Array.isArray(v)) return v.map(showValue).join(", ");
  if (typeof v === "string") return valueLabels[v] ?? v;
  if (v && typeof v === "object") return Object.values(v).map(showValue).join(", ");
  return String(v ?? "");
}
