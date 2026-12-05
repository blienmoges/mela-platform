"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { SupportId } from "./institutions";
import { makeToken } from "./report";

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
  withdrawnAt?: number;
  withdrawReason?: string;
  scope: { incident: string[]; context: string; story: string; files: SharedFile[]; excluded: number; purpose: string };
  contact: Contact;
  messages: Message[];
  appointment?: { proposed: string; type: string; location: string; confirmed: boolean };
  infoRequest?: { requested: string; purpose: string; status: "open" | "answered" | "declined"; response?: string };
  updateAcknowledged?: boolean;
  /** Seeded preview data, or centre responses produced by the preview simulator. */
  demo?: boolean;
  simulated?: boolean;
};

export type NewReferral = Pick<Referral, "kind" | "institution" | "supports" | "scope" | "contact">;

export const DEMO_TOKEN = "MELA-DEMO-8419";
export const MAX_ATTEMPTS = 5;
export const LOCK_MS = 60_000;

export const stageLabels = ["Request recorded", "Accepted by the centre", "Appointment being arranged", "Follow-up and next services"];

const demoBase = new Date(2026, 11, 4, 10, 15).getTime();
const min = 60_000;
const demo: Referral = {
  ref: "REF-2026-8419",
  token: DEMO_TOKEN,
  kind: "report",
  institution: "menelik-ii",
  supports: ["healthcare", "psychosocial"],
  createdAt: demoBase,
  stage: 2,
  stageAt: [demoBase, demoBase + 75 * min, demoBase + 90 * min],
  scope: {
    incident: ["Physical violence"],
    context: "Addis Ababa • Within the past 72 hours",
    story: "Seeking confidential medical treatment and counselling support in Addis Ababa without police involvement.",
    files: [{ name: "voice-note-01.m4a", kind: "Audio", size: 1.2e6, duration: 78 }],
    excluded: 1,
    purpose: "Healthcare & psychosocial care preparation",
  },
  contact: { method: "Messages in Track My Request", phone: "", time: "Anytime" },
  messages: [
    { id: 2, from: "centre", at: demoBase + 90 * min, text: "Hello, your request has been received. We are arranging a quiet appointment slot for you and will share the time here soon." },
    { id: 1, from: "centre", at: demoBase + 77 * min, text: "Thank you for reaching out. If you prefer a different phone number or safe contact time, you can update it anytime." },
  ],
  appointment: {
    proposed: "Tomorrow, 10:00 AM – 11:00 AM",
    type: "Confidential Healthcare & Psychosocial Intake",
    location: "Addis Ababa • Private One-Stop Wing",
    confirmed: false,
  },
  infoRequest: {
    requested: "Preferred language and general availability window for medical intake.",
    purpose: "To arrange an interpreter or appropriate staff availability.",
    status: "open",
  },
  demo: true,
};

type Store = {
  referrals: Referral[];
  activeRef: string | null;
  active: Referral | null;
  lastCreated: Referral | null;
  create: (r: NewReferral) => Referral;
  /** Returns the referral for a token, or a failure reason. Never reveals whether other records exist. */
  unlock: (token: string) => { ok: true; referral: Referral } | { ok: false; reason: "invalid" | "rate-limit" | "unavailable" };
  open: (ref: string) => void;
  lock: () => void;
  lockedUntil: number;
  patch: (ref: string, fn: (r: Referral) => Referral) => void;
  simulateNext: (ref: string) => void;
};

const Ctx = createContext<Store | null>(null);

const refNumber = (prefix: string) => `${prefix}-${new Date().getFullYear()}-${String(1000 + Math.floor(Math.random() * 9000))}`;

export const normalizeToken = (t: string) => t.trim().toUpperCase().replace(/\s+/g, "");
export const tokenLooksValid = (t: string) => /^MELA-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(t);

export function ReferralProvider({ children }: { children: ReactNode }) {
  const [referrals, setReferrals] = useState<Referral[]>([demo]);
  const [activeRef, setActiveRef] = useState<string | null>(null);
  const [lastRef, setLastRef] = useState<string | null>(null);
  const [failures, setFailures] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);

  const create = useCallback((r: NewReferral) => {
    const now = Date.now();
    const referral: Referral = {
      ...r,
      ref: refNumber(r.kind === "report" ? "REF" : "REQ"),
      token: makeToken(),
      createdAt: now,
      stage: 0,
      stageAt: [now],
      messages: [],
    };
    setReferrals((all) => [...all, referral]);
    setLastRef(referral.ref);
    return referral;
  }, []);

  const unlock = useCallback<Store["unlock"]>(
    (raw) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return { ok: false, reason: "unavailable" };
      if (Date.now() < lockedUntil) return { ok: false, reason: "rate-limit" };
      const token = normalizeToken(raw);
      const found = tokenLooksValid(token) ? referrals.find((r) => r.token === token) : undefined;
      if (!found) {
        const n = failures + 1;
        setFailures(n);
        if (n >= MAX_ATTEMPTS) {
          setLockedUntil(Date.now() + LOCK_MS);
          setFailures(0);
          return { ok: false, reason: "rate-limit" };
        }
        return { ok: false, reason: "invalid" };
      }
      setFailures(0);
      setActiveRef(found.ref);
      return { ok: true, referral: found };
    },
    [referrals, failures, lockedUntil],
  );

  const patch = useCallback((ref: string, fn: (r: Referral) => Referral) => {
    setReferrals((all) => all.map((r) => (r.ref === ref ? fn(r) : r)));
  }, []);

  const simulateNext = useCallback(
    (ref: string) =>
      patch(ref, (r) => {
        if (r.withdrawnAt || r.stage >= 3) return r;
        const now = Date.now();
        const nextId = Math.max(0, ...r.messages.map((m) => m.id)) + 1;
        const stage = r.stage + 1;
        const next: Referral = { ...r, stage, stageAt: [...r.stageAt, now], simulated: true };
        if (stage === 1) {
          next.messages = [{ id: nextId, from: "centre", at: now, simulated: true, text: "Thank you for reaching out. A coordinator has reviewed your request. If you prefer a different safe contact time, you can update it anytime." }, ...r.messages];
        }
        if (stage === 2) {
          next.messages = [{ id: nextId, from: "centre", at: now, simulated: true, text: "We are arranging a quiet appointment slot for you and will share the time here soon." }, ...r.messages];
          next.appointment = { proposed: "Tomorrow, 10:00 AM – 11:00 AM", type: "Confidential intake", location: "Private intake desk (details shared by the centre)", confirmed: false };
          next.infoRequest = { requested: "Preferred language and general availability window for intake.", purpose: "To arrange an interpreter or appropriate staff availability.", status: "open" };
        }
        if (stage === 3) {
          next.messages = [{ id: nextId, from: "centre", at: now, simulated: true, text: "Thank you for attending. We can arrange ongoing counselling or other support whenever you are ready." }, ...r.messages];
        }
        return next;
      }),
    [patch],
  );

  const value = useMemo<Store>(() => {
    const byRef = (ref: string | null) => referrals.find((r) => r.ref === ref) ?? null;
    return {
      referrals,
      activeRef,
      active: byRef(activeRef),
      lastCreated: byRef(lastRef),
      create,
      unlock,
      open: setActiveRef,
      lock: () => setActiveRef(null),
      lockedUntil,
      patch,
      simulateNext,
    };
  }, [referrals, activeRef, lastRef, create, unlock, lockedUntil, patch, simulateNext]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useReferrals() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useReferrals must be used inside ReferralProvider");
  return ctx;
}

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
export const fmtDate = (t: number) => dateFmt.format(t);
export const fmtDateTime = (t: number) => `${dateFmt.format(t)} • ${timeFmt.format(t)}`;
