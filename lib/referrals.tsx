"use client";

/**
 * Referral store, backed by the Mela API.
 *
 * The screens use the same interface as the original preview store (create / unlock / patch / simulateNext),
 * but every action is now persisted by the backend:
 *   create      -> POST /reports (multipart, files included) or POST /assistance
 *   unlock      -> POST /track, then GET /me with the private token
 *   patch       -> diffed into the matching API call (contact, note, info request, appointment, withdraw...)
 *   simulateNext-> POST /demo/simulate-centre/{id}: the backend acts as the receiving centre
 * Tokens live only in memory for this tab. Nothing is written to localStorage.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { SupportId } from "./institutions";
import {
  api,
  ApiError,
  contactFromApi,
  contactToApi,
  incidentLabelsFromApi,
  supportsFromApi,
  timeframeFromApi,
  titleCase,
} from "./api";

export type SharedFile = { name: string; kind: "Audio" | "Photo" | "Video"; size: number; url?: string; duration?: number };
export type Message = { id: number; from: "centre" | "you"; at: number; text: string; simulated?: boolean };
export type Contact = { method: string; phone: string; time: string };

export type Referral = {
  ref: string;
  token: string;
  kind: "report" | "assistance";
  institution: string;
  supports: SupportId[];
  createdAt: number;
  /** 0 recorded · 1 accepted · 2 appointment being arranged · 3 follow-up */
  stage: number;
  stageAt: number[];
  /** When a helper at the institution first opened it (she always sees this). */
  openedAt?: number;
  withdrawnAt?: number;
  withdrawReason?: string;
  /** Her answer to "Did you get the help you needed?" */
  outcome?: "yes" | "partly" | "no";
  scope: { incident: string[]; context: string; story: string; files: SharedFile[]; excluded: number; purpose: string };
  contact: Contact;
  messages: Message[];
  appointment?: { proposed: string; type: string; location: string; confirmed: boolean };
  infoRequest?: { requested: string; purpose: string; status: "open" | "answered" | "declined"; response?: string };
  updateAcknowledged?: boolean;
  demo?: boolean;
  simulated?: boolean;
  /** Backend ids and transient UI state. */
  apiId?: string;
  infoRequestId?: number;
  pending?: boolean;
  error?: string;
};

/** What the screens hand over when submitting; `submission` carries the raw values for the API. */
export type Submission =
  | { type: "report"; report: Record<string, unknown>; files: { url: string; name: string; mime: string; include: boolean }[] }
  | { type: "assistance"; body: Record<string, unknown> };

export type NewReferral = Pick<Referral, "kind" | "institution" | "supports" | "scope" | "contact"> & { submission?: Submission };

/** Kept for the Track screen's "sample code" helper; a real sample is created by the backend on demand. */
export const DEMO_TOKEN = "Load a live sample";
export const MAX_ATTEMPTS = 5;
export const LOCK_MS = 60_000;

export const stageLabels = ["Request recorded", "Accepted by the centre", "Appointment being arranged", "Follow-up and next services"];

type UnlockResult =
  | { ok: true; referral: Referral }
  | { ok: false; reason: "invalid" | "rate-limit" | "unavailable" | "expired" };

type Store = {
  referrals: Referral[];
  activeRef: string | null;
  active: Referral | null;
  lastCreated: Referral | null;
  create: (r: NewReferral) => Referral;
  unlock: (token: string) => Promise<UnlockResult>;
  loadSample: () => Promise<string | null>;
  open: (ref: string) => void;
  lock: () => void;
  lockedUntil: number;
  patch: (ref: string, fn: (r: Referral) => Referral) => void;
  simulateNext: (ref: string) => void;
  refresh: (token: string) => Promise<Referral[]>;
};

const Ctx = createContext<Store | null>(null);

export const normalizeToken = (t: string) => t.trim().toUpperCase().replace(/\s+/g, "");
export const tokenLooksValid = (t: string) => /^MELA(-[A-Z0-9]{4}){2,5}$/.test(t);

// ---------------------------------------------------------------- API -> view model

type ApiView = {
  referral_id: string;
  reference: string;
  institution: { id: string };
  requested_assistance: string[];
  status: string;
  progress: { step: string; at: string | null }[];
  authorized_scope: {
    fields: { field: string }[];
    attachments: { evidence_id: string; filename?: string; mime?: string }[];
    text_description?: string;
  };
  messages: { id: number; from: string; text: string; at: string }[];
  info_requests: { id: number; information_requested: string; purpose: string; state: string; at: string }[];
  appointment: { appointment_type: string; proposed_datetime: string; location_arrival: string; confirmed: boolean } | null;
  withdraw_reason: string | null;
  outcome?: "yes" | "partly" | "no" | null;
  created_at: string;
  timeline: { event: string; at: string }[];
};
type ApiMe = {
  kind: "report" | "assistance";
  content: Record<string, unknown>;
  referrals: ApiView[];
  attachments: { evidence_id: string }[];
};

const STAGE: Record<string, number> = { sent: 0, accepted: 1, appointment_being_arranged: 2, appointment_confirmed: 2, follow_up: 3, closed: 3 };
const ms = (t?: string | null) => (t ? Date.parse(t) : 0);
const kindOf = (mime?: string): SharedFile["kind"] => (mime?.startsWith("audio") ? "Audio" : mime?.startsWith("video") ? "Video" : "Photo");

function toReferral(me: ApiMe, v: ApiView, token: string): Referral {
  const c = me.content as Record<string, string & string[]>;
  const fields = new Set(v.authorized_scope.fields.map((f) => f.field));
  const withdrawn = v.timeline.find((e) => e.event === "withdrawn");
  const ctx = [fields.has("region") && c.region, fields.has("when") && timeframeFromApi(c.when), fields.has("situational_context") && c.situational_context]
    .filter(Boolean).join(" • ");
  const supports = supportsFromApi(v.requested_assistance);
  const info = v.info_requests[0];
  const shared = v.authorized_scope.attachments;
  return {
    ref: v.reference,
    token,
    apiId: v.referral_id,
    kind: me.kind,
    institution: v.institution.id,
    supports,
    createdAt: ms(v.created_at),
    stage: STAGE[v.status] ?? 0,
    stageAt: v.progress.map((p) => ms(p.at)).filter(Boolean),
    openedAt: ms(v.timeline.find((e) => e.event === "opened")?.at) || undefined,
    withdrawnAt: withdrawn ? ms(withdrawn.at) : undefined,
    withdrawReason: v.withdraw_reason ?? undefined,
    outcome: v.outcome ?? undefined,
    scope: {
      incident: fields.has("incident_types") ? incidentLabelsFromApi(c.incident_types) : [],
      context: ctx || (me.kind === "assistance" ? `${c.region ?? ""}` : ""),
      story: v.authorized_scope.text_description ?? (fields.has("preferences") ? (c.preferences as string) ?? "" : ""),
      files: shared.map((a) => ({ name: a.filename ?? "attachment", kind: kindOf(a.mime), size: 0 })),
      excluded: Math.max(0, me.attachments.length - shared.length),
      purpose: me.kind === "report" ? "Review of requested support and care preparation" : `${supports.join(", ")} — no incident details`,
    },
    contact: { method: contactFromApi(c.contact_method), phone: (c.safe_contact as string) ?? "", time: titleCase(c.safe_times as string) },
    messages: v.messages.map((m) => ({ id: m.id, from: m.from === "You" ? "you" : "centre", at: ms(m.at), text: m.text })),
    appointment: v.appointment
      ? { proposed: v.appointment.proposed_datetime, type: v.appointment.appointment_type, location: v.appointment.location_arrival, confirmed: v.appointment.confirmed }
      : undefined,
    infoRequest: info
      ? { requested: info.information_requested, purpose: info.purpose, status: info.state === "pending" ? "open" : info.state === "declined" ? "declined" : "answered" }
      : undefined,
    infoRequestId: info?.id,
    updateAcknowledged: v.timeline.some((e) => e.event === "update_acknowledged"),
  };
}

async function blobOf(url: string) {
  return (await fetch(url)).blob();
}

/** Push the difference between two versions of a referral to the backend. */
async function syncPatch(prev: Referral, next: Referral) {
  const { token, apiId } = prev;
  if (!token || !apiId) return;
  const base = `/me/referrals/${apiId}`;
  if (!prev.withdrawnAt && next.withdrawnAt) {
    await api(`${base}/withdraw`, { token, json: { reason: next.withdrawReason ?? "prefer_not_to_specify" } });
    return;
  }
  if (JSON.stringify(prev.contact) !== JSON.stringify(next.contact)) {
    await api(`${base}/contact`, {
      token,
      json: { contact_method: contactToApi(next.contact.method), safe_contact: next.contact.phone || null, safe_times: next.contact.time, consent: true },
    });
  }
  const answer = next.infoRequest?.response;
  const newNotes = next.messages.filter((m) => m.from === "you" && !prev.messages.some((p) => p.id === m.id) && m.text !== answer);
  for (const m of newNotes) await api(`${base}/messages`, { token, json: { text: m.text } });
  if (prev.infoRequest?.status === "open" && next.infoRequest && next.infoRequest.status !== "open" && prev.infoRequestId) {
    await api(`${base}/info-requests/${prev.infoRequestId}`, {
      token,
      json: next.infoRequest.status === "declined" ? { decline: true } : { response: next.infoRequest.response ?? "", consent: true },
    });
  }
  if (prev.appointment && !prev.appointment.confirmed && next.appointment?.confirmed) await api(`${base}/appointment/confirm`, { token, method: "POST" });
  if (!prev.updateAcknowledged && next.updateAcknowledged) await api(`${base}/acknowledge`, { token, method: "POST" });
}

// ---------------------------------------------------------------- provider

export function ReferralProvider({ children }: { children: ReactNode }) {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [activeRef, setActiveRef] = useState<string | null>(null);
  const [lastRef, setLastRef] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState(0);
  const latest = useRef(referrals);
  latest.current = referrals;

  const merge = useCallback((fresh: Referral[], replaceRef?: string) => {
    setReferrals((all) => {
      const keep = all.filter((r) => r.ref !== replaceRef && !fresh.some((f) => f.apiId && f.apiId === r.apiId));
      return [...keep, ...fresh];
    });
  }, []);

  const refresh = useCallback(
    async (token: string) => {
      const me = await api<ApiMe>("/me", { token });
      const fresh = me.referrals.map((v) => toReferral(me, v, token));
      merge(fresh);
      return fresh;
    },
    [merge],
  );

  const create = useCallback(
    (r: NewReferral) => {
      const placeholder: Referral = {
        ...r,
        ref: "Sending securely…",
        token: "",
        createdAt: Date.now(),
        stage: 0,
        stageAt: [Date.now()],
        messages: [],
        pending: true,
      };
      setReferrals((all) => [...all, placeholder]);
      setLastRef(placeholder.ref);
      (async () => {
        try {
          const sub = r.submission;
          let token: string;
          let reference: string;
          if (sub?.type === "assistance") {
            const res = await api<{ access_token: string; referral: { reference: string } }>("/assistance", { json: { ...sub.body, consent: true } });
            token = res.access_token;
            reference = res.referral.reference;
          } else {
            const form = new FormData();
            const report = sub?.type === "report" ? sub.report : { needs: [] };
            form.append("report", JSON.stringify(report));
            form.append("share", JSON.stringify({ institution_id: r.institution }));
            form.append("consent", "true");
            const files = sub?.type === "report" ? sub.files : [];
            for (const f of files) form.append("files", new File([await blobOf(f.url)], f.name, { type: f.mime }));
            form.append("include", JSON.stringify(files.map((f) => f.include)));
            const res = await api<{ access_token: string; referral: { reference: string } }>("/reports", { form });
            token = res.access_token;
            reference = res.referral.reference;
          }
          const me = await api<ApiMe>("/me", { token });
          const fresh = me.referrals.map((v) => toReferral(me, v, token));
          merge(fresh, placeholder.ref);
          setLastRef(reference);
        } catch (e) {
          const msg = e instanceof ApiError ? e.message : "Mela could not be reached. Nothing was shared.";
          setReferrals((all) => all.map((x) => (x.ref === placeholder.ref ? { ...x, pending: false, error: msg } : x)));
        }
      })();
      return placeholder;
    },
    [merge],
  );

  const unlock = useCallback<Store["unlock"]>(
    async (raw) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return { ok: false, reason: "unavailable" };
      if (Date.now() < lockedUntil) return { ok: false, reason: "rate-limit" };
      const token = normalizeToken(raw);
      try {
        const t = await api<{ state: string }>("/track", { json: { token } });
        if (t.state === "rate_limited") {
          setLockedUntil(Date.now() + LOCK_MS);
          return { ok: false, reason: "rate-limit" };
        }
        if (t.state === "expired") return { ok: false, reason: "expired" };
        if (t.state !== "ok") return { ok: false, reason: "invalid" };
        const fresh = await refresh(token);
        if (!fresh.length) return { ok: false, reason: "invalid" };
        const pick = fresh.find((r) => !r.withdrawnAt) ?? fresh[0];
        setActiveRef(pick.ref);
        return { ok: true, referral: pick };
      } catch {
        return { ok: false, reason: "unavailable" };
      }
    },
    [lockedUntil, refresh],
  );

  const loadSample = useCallback(async () => {
    try {
      return (await api<{ access_token: string }>("/demo/sample-referral", { method: "POST" })).access_token;
    } catch {
      return null;
    }
  }, []);

  const patch = useCallback(
    (ref: string, fn: (r: Referral) => Referral) => {
      const prev = latest.current.find((r) => r.ref === ref);
      if (!prev) return;
      const next = fn(prev);
      setReferrals((all) => all.map((r) => (r.ref === ref ? next : r)));
      syncPatch(prev, next)
        .then(() => refresh(prev.token))
        .catch(() => setReferrals((all) => all.map((r) => (r.ref === ref ? { ...prev, error: "Could not save. Please try again." } : r))));
    },
    [refresh],
  );

  const simulateNext = useCallback(
    (ref: string) => {
      const r = latest.current.find((x) => x.ref === ref);
      if (!r?.apiId) return;
      api(`/demo/simulate-centre/${r.apiId}`, { method: "POST" }).then(() => refresh(r.token)).catch(() => undefined);
    },
    [refresh],
  );

  // Keep the open request fresh so centre replies appear without reloading.
  useEffect(() => {
    const r = referrals.find((x) => x.ref === activeRef);
    if (!r?.token) return;
    const id = setInterval(() => refresh(r.token).catch(() => undefined), 8000);
    return () => clearInterval(id);
  }, [activeRef, referrals, refresh]);

  const value = useMemo<Store>(() => {
    const byRef = (ref: string | null) => referrals.find((r) => r.ref === ref) ?? null;
    return {
      referrals,
      activeRef,
      active: byRef(activeRef),
      lastCreated: byRef(lastRef),
      create,
      unlock,
      loadSample,
      open: setActiveRef,
      lock: () => setActiveRef(null),
      lockedUntil,
      patch,
      simulateNext,
      refresh,
    };
  }, [referrals, activeRef, lastRef, create, unlock, loadSample, lockedUntil, patch, simulateNext, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useReferrals() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useReferrals must be used inside ReferralProvider");
  return ctx;
}

// Dates follow the interface language (Amharic month names when Amharic is selected).
const isAm = () => typeof document !== "undefined" && document.documentElement.lang === "am";
const dateFmt = () => new Intl.DateTimeFormat(isAm() ? "am-ET" : "en-US", { month: "short", day: "numeric", year: "numeric" });
const timeFmt = () => new Intl.DateTimeFormat(isAm() ? "am-ET" : "en-GB", { hour: "2-digit", minute: "2-digit" });
export const fmtDate = (t: number) => dateFmt().format(t);
export const fmtDateTime = (t: number) => `${dateFmt().format(t)} • ${timeFmt().format(t)}`;
