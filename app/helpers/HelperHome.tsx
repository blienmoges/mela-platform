"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { btn, card } from "@/components/ui";
import { institutions } from "@/lib/institutions";
import { clearSession, helperApi, loadSession, saveSession, showValue, statusLabels, type HelperSession, type InboxItem } from "@/lib/helpers";
import { HelperShell } from "./HelperShell";

const field = "mt-1.5 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none";
const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

/** Links from the survivor side (demo) carry ?institution=…&case=… so the right inbox and case open. */
function linkTarget() {
  const q = new URLSearchParams(window.location.search);
  return { institution: q.get("institution"), caseId: q.get("case") };
}

function SignIn({ onSignedIn }: { onSignedIn: (s: HelperSession) => void }) {
  const [institutionId, setInstitutionId] = useState(institutions[0].slug);
  useEffect(() => {
    const { institution } = linkTarget();
    if (institution && institutions.some((i) => i.slug === institution)) queueMicrotask(() => setInstitutionId(institution));
  }, []);
  const [keyText, setKeyText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const signIn = async (raw: string) => {
    setError(null);
    try {
      const k = JSON.parse(raw) as { institution_id?: string; api_secret: string; private_key: string };
      const s = { institutionId: k.institution_id ?? institutionId, secret: k.api_secret, privateKey: k.private_key };
      await helperApi(s, "/referrals"); // verifies the secret
      saveSession(s);
      onSignedIn(s);
    } catch {
      setError("This institution key was not accepted. Check that you pasted the whole key.");
    }
  };

  return (
    <div className="mx-auto max-w-lg px-6 py-14">
      <h1 className="text-2xl font-bold tracking-tight">Helper Portal</h1>
      <p className="mt-1 text-[13px] text-muted">
        For health workers, lawyers, police units, shelters and counsellors receiving Mela referrals. You see only what each survivor chose to share with your institution.
      </p>
      <form onSubmit={(e) => { e.preventDefault(); signIn(keyText); }} className={`${card} mt-6 space-y-4`}>
        <label className="block text-[12px] font-semibold">
          Your institution
          <select value={institutionId} onChange={(e) => setInstitutionId(e.target.value)} className={field}>
            {institutions.map((i) => <option key={i.slug} value={i.slug}>{i.name}</option>)}
          </select>
        </label>
        <label className="block text-[12px] font-semibold">
          Institution key
          <textarea value={keyText} onChange={(e) => setKeyText(e.target.value)} rows={3} placeholder="Paste the key your institution received when it joined Mela" className={`${field} font-mono text-[11px]`} />
        </label>
        {error && <p role="alert" className="text-[12px] text-red-700">{error}</p>}
        <button type="submit" disabled={!keyText.trim()} className={`${btn.primary} w-full`}>Sign in</button>
        <button
          type="button"
          onClick={async () => signIn(JSON.stringify(await api(`/demo/institution-credentials/${institutionId}`)))}
          className={`${btn.soft} w-full`}
        >
          Use demo key for this institution
        </button>
        <p className="text-[11px] text-muted">The key stays in this browser tab only and is removed when you sign out.</p>
      </form>
    </div>
  );
}

/** A short two-note chime so a helper at the desk notices a new referral. */
function chime() {
  try {
    const ctx = new AudioContext();
    [660, 880].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18);
      o.stop(ctx.currentTime + i * 0.18 + 0.32);
    });
  } catch {}
}

function Inbox({ session }: { session: HelperSession }) {
  const [items, setItems] = useState<InboxItem[] | null>(null);
  const [arrived, setArrived] = useState<string[]>([]);
  const known = useRef<Set<string> | null>(null);

  const load = useCallback(
    () =>
      helperApi<InboxItem[]>(session, "/referrals")
        .then((list) => {
          // Anything not in the previous poll has just arrived from a survivor.
          if (known.current) {
            const fresh = list.filter((i) => !known.current!.has(i.referral_id)).map((i) => i.reference);
            if (fresh.length) {
              setArrived((a) => [...fresh, ...a]);
              chime();
            }
          }
          known.current = new Set(list.map((i) => i.referral_id));
          setItems(list);
        })
        .catch(() => setItems((cur) => cur ?? [])),
    [session],
  );
  useEffect(() => {
    queueMicrotask(load);
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const newCount = items?.filter((i) => i.status === "sent").length ?? 0;
  useEffect(() => {
    const base = "Helper Portal — Mela";
    document.title = newCount ? `(${newCount}) ${base}` : base;
  }, [newCount]);

  const sorted = items ? [...items].sort((a, b) => Number(b.status === "sent") - Number(a.status === "sent") || b.created_at.localeCompare(a.created_at)) : null;
  const open = items?.filter((i) => !["closed", "declined"].includes(i.status)) ?? [];
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Referrals</h1>
          <p className="mt-1 text-[13px] text-muted">
            <strong className="text-plum-800">{newCount} new</strong> • {open.length} open • Respond within 48 hours. Survivors see when you open, accept and reply.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 text-[12px] text-muted">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" /> Live: new referrals appear here automatically
        </span>
      </div>
      {arrived.length > 0 && (
        <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-900">
          <span><strong>New referral received:</strong> {arrived.join(", ")}</span>
          <button onClick={() => setArrived([])} className="text-[12px] font-medium underline">Dismiss</button>
        </div>
      )}
      <div className="mt-6 overflow-hidden rounded-2xl border border-lilac-200 bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-lilac-100 text-[11px] text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Reference</th>
              <th className="px-4 py-3 font-medium">Support asked for</th>
              <th className="px-4 py-3 font-medium">Region</th>
              <th className="px-4 py-3 font-medium">Received</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-lilac-200">
            {items === null && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted">Loading…</td></tr>}
            {items?.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted">No referrals yet.</td></tr>}
            {sorted?.map((i) => (
              <tr key={i.referral_id} className={i.safety_alert ? "bg-red-50/60" : i.status === "sent" ? "bg-emerald-50/60" : undefined}>
                <td className="px-4 py-3">
                  <Link href={`/helpers/${i.referral_id}`} className="font-semibold text-plum-800 hover:underline">{i.reference}</Link>
                  {i.safety_alert && <span className="ml-2 rounded-full bg-red-700 px-2 py-0.5 text-[10px] font-semibold text-white">Safety alert</span>}
                  {i.overdue && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">Overdue</span>}
                </td>
                <td className="px-4 py-3">{showValue((i.category ?? "").split(",").filter(Boolean))}</td>
                <td className="px-4 py-3">{i.region ?? "Not shared"}</td>
                <td className="px-4 py-3 text-muted">{fmt(i.created_at)}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${i.status === "sent" ? "bg-emerald-600 text-white" : "bg-lilac-200 text-plum-800"}`}>{statusLabels[i.status] ?? i.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function HelperHome() {
  const router = useRouter();
  const [session, setSession] = useState<HelperSession | null | undefined>(undefined);
  useEffect(() => {
    const { institution } = linkTarget();
    let s = loadSession();
    // A link for another institution's case needs that institution's key.
    if (s && institution && s.institutionId !== institution) {
      clearSession();
      s = null;
    }
    queueMicrotask(() => setSession(s));
  }, []);
  // Arrived from a survivor-side demo link: go straight to that case once signed in.
  useEffect(() => {
    const { caseId } = linkTarget();
    if (session && caseId) router.replace(`/helpers/${caseId}`);
  }, [session, router]);
  const signOut = () => {
    clearSession();
    setSession(null);
  };
  return (
    <HelperShell institutionId={session?.institutionId} onSignOut={signOut}>
      {session === undefined ? null : session ? <Inbox session={session} /> : <SignIn onSignedIn={setSession} />}
    </HelperShell>
  );
}
