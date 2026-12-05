/**
 * Mela backend client. All calls go to /api/v1 on this site; next.config.ts proxies them to the
 * FastAPI backend (MELA_API_URL, default http://localhost:8077). The private token is only ever
 * sent in the X-Mela-Token header or a POST body — never in a URL.
 */
import { incidentTypes } from "./report";
import type { SupportId } from "./institutions";

export const API = "/api/v1";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T = unknown>(
  path: string,
  opts: { method?: string; json?: unknown; form?: FormData; token?: string; headers?: Record<string, string> } = {},
): Promise<T> {
  const headers: Record<string, string> = { ...(opts.headers ?? {}) };
  if (opts.token) headers["X-Mela-Token"] = opts.token;
  let body: BodyInit | undefined;
  if (opts.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.json);
  } else if (opts.form) {
    body = opts.form;
  }
  const res = await fetch(`${API}${path}`, { method: opts.method ?? (body ? "POST" : "GET"), headers, body, cache: "no-store" });
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const j = await res.json();
      msg = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail ?? j);
    } catch {}
    throw new ApiError(res.status, msg);
  }
  return (res.headers.get("content-type") ?? "").includes("application/json") ? res.json() : (res as unknown as T);
}

// ---------------------------------------------------------------- vocabulary mapping (frontend labels <-> backend ids)

const supportToApi: Record<SupportId, string> = {
  healthcare: "healthcare", legal: "legal", psychosocial: "psychosocial", safety: "protection",
  shelter: "shelter", economic: "economic", rehab: "rehabilitation", unsure: "not_sure",
};
const supportFromApiMap = Object.fromEntries(Object.entries(supportToApi).map(([k, v]) => [v, k])) as Record<string, SupportId>;
export const supportsToApi = (s: SupportId[]) => s.map((x) => supportToApi[x]);
export const supportsFromApi = (s: string[]) => s.map((x) => supportFromApiMap[x]).filter(Boolean) as SupportId[];

const incidentToApi: Record<string, string> = { tech: "technology", harmful: "harmful_practice", unspecified: "prefer_not_to_specify" };
const incidentFromApiMap = Object.fromEntries(Object.entries(incidentToApi).map(([k, v]) => [v, k]));
export const incidentsToApi = (ids: string[]) => ids.map((t) => incidentToApi[t] ?? t);
export const incidentLabelsFromApi = (ids: string[] = []) =>
  ids.filter((t) => t !== "prefer_not_to_specify")
    .map((t) => incidentFromApiMap[t] ?? t)
    .map((t) => incidentTypes.find((x) => x.id === t)?.title ?? t);

const timeframeMap: Record<string, string> = {
  "Within the past 72 hours": "last_72_hours",
  "Within the past month": "last_month",
  "More than a month ago": "longer_ago",
  Ongoing: "ongoing",
  "Prefer not to answer": "prefer_not_to_answer",
};
const timeframeBack = Object.fromEntries(Object.entries(timeframeMap).map(([k, v]) => [v, k]));
export const timeframeToApi = (label: string) => timeframeMap[label];
export const timeframeFromApi = (id?: string | null) => (id ? timeframeBack[id] ?? id : "");

const contactMap: Record<string, string> = {
  "Messages in Track My Request": "track_messages",
  "Phone call": "phone_call",
  "No contact — I will check myself": "no_contact",
  "Safe contact provided": "phone_call",
};
const contactBack: Record<string, string> = {
  track_messages: "Messages in Track My Request", phone_call: "Phone call", sms: "Phone call", no_contact: "No contact — I will check myself",
};
export const contactToApi = (label: string) => contactMap[label] ?? "track_messages";
export const contactFromApi = (id?: string | null) => (id ? contactBack[id] ?? id : "Messages in Track My Request");

export const regionToApi = (label: string) => (label === "Prefer not to say" ? null : label);

export const titleCase = (s?: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "Anytime");
