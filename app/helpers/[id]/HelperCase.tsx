"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { btn, card } from "@/components/ui";
import {
  clearSession, fieldLabels, helperApi, helperAttachment, loadSession, showValue, statusLabels,
  type HelperSession, type InboxItem, type OpenedReferral, type ThreadItem,
} from "@/lib/helpers";
import { HelperShell } from "../HelperShell";
import { ethTime, fetchProof, sha256File } from "@/lib/proof";

const field = "mt-1.5 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2 text-[13px] focus:border-plum-600 focus:outline-none";
const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const nextSteps: { status: string; label: string }[] = [
  { status: "accepted", label: "Accept" },
  { status: "appointment_being_arranged", label: "Arranging appointment" },
  { status: "follow_up", label: "Follow-up" },
  { status: "closed", label: "Close case" },
];

const safeTemplates = [
  "Your request has been received. We will share a time here soon.",
  "Your appointment is confirmed. Please come at the time shown here.",
  "Thank you for coming. We are here whenever you need more support.",
];

const kindLabel: Record<string, string> = {
  message: "Message", info_request: "Information requested", info_response: "Her answer", info_declined: "She chose not to answer",
  appointment: "Appointment proposed", appointment_confirmed: "She confirmed the appointment", contact_update: "She changed how to contact her",
};

function ThreadEntry({ m }: { m: ThreadItem }) {
  const fromHer = m.sender === "survivor";
  const body =
    m.text ??
    (typeof m.content === "string" ? m.content : m.content ? Object.entries(m.content).map(([k, v]) => `${fieldLabels[k] ?? k}: ${showValue(v)}`).join(" • ") : "") ??
    "";
  const data = m.data
    ? [m.data.information_requested, m.data.appointment_type, m.data.proposed_datetime, m.data.location_arrival].filter(Boolean).join(" • ")
    : "";
  return (
    <li className={`rounded-xl border px-4 py-3 text-[13px] ${fromHer ? "border-plum-200 bg-lilac-100" : "border-lilac-200 bg-white"}`}>
      <p className="text-[11px] text-muted">{fromHer ? "Survivor" : "Your institution"} • {kindLabel[m.kind] ?? m.kind} • {fmt(m.at)}</p>
      {body && <p className="mt-1">{body}</p>}
      {data && <p className="mt-1">{data}</p>}
    </li>
  );
}

function Case({ session, id }: { session: HelperSession; id: string }) {
  const [opened, setOpened] = useState<OpenedReferral | null>(null);
  const [thread, setThread] = useState<ThreadItem[]>([]);
  const [meta, setMeta] = useState<InboxItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [appt, setAppt] = useState({ appointment_type: "", proposed_datetime: "", location_arrival: "" });
  const [info, setInfo] = useState({ information_requested: "", purpose: "" });

  const load = useCallback(async () => {
    try {
      const [o, t, inbox] = await Promise.all([
        helperApi<OpenedReferral>(session, `/referrals/${id}`, { decrypt: true }),
        helperApi<ThreadItem[]>(session, `/referrals/${id}/thread`, { decrypt: true }),
        helperApi<InboxItem[]>(session, "/referrals"),
      ]);
      setOpened(o);
      setThread(t);
      setMeta(inbox.find((i) => i.referral_id === id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "This referral cannot be opened.");
    }
  }, [session, id]);
  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  const act = async (path: string, json: unknown, done: string) => {
    setNotice(null);
    try {
      await helperApi(session, `/referrals/${id}${path}`, { json });
      setNotice(done);
      await load();
      return true;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "That did not work. Please try again.");
      return false;
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-14 text-center">
        <h1 className="text-xl font-bold">This referral is not available</h1>
        <p className="mt-2 text-[13px] text-muted">{error}</p>
        <Link href="/helpers" className={`${btn.secondary} mt-5`}>Back to referrals</Link>
      </div>
    );
  }
  if (!opened) return <p className="px-6 py-14 text-center text-[13px] text-muted">Opening securely…</p>;

  const shared = Object.entries(opened.shared_by_survivor).filter(([k, v]) => !k.startsWith("_") && k !== "reference" && k !== "attachments" && v !== null && v !== "" && !(Array.isArray(v) && !v.length));
  const files = opened.shared_by_survivor.attachments ?? [];

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <Link href="/helpers" className="text-[12px] font-medium text-plum-800 hover:underline">← All referrals</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{meta?.reference ?? "Referral"}</h1>
        {meta && <span className="rounded-full bg-lilac-200 px-3 py-1 text-[12px] font-medium text-plum-800">{statusLabels[meta.status] ?? meta.status}</span>}
      </div>

      {opened.safety_alert && (
        <div role="alert" className="mt-4 rounded-2xl border border-red-300 bg-red-50 p-4 text-[13px] text-red-900">
          <p className="font-semibold">Safety alert</p>
          <p className="mt-1">{opened.safety_alert}</p>
        </div>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className={card}>
            <h2 className="font-semibold">What she chose to share with you</h2>
            <dl className="mt-4 space-y-3">
              {shared.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[11px] text-muted">{fieldLabels[k] ?? k}</dt>
                  <dd className={`text-[13px] ${k === "narrative" ? "whitespace-pre-line rounded-lg bg-lilac-50 p-3" : "font-medium"}`}>{showValue(v)}</dd>
                </div>
              ))}
              {files.length > 0 && (
                <div>
                  <dt className="text-[11px] text-muted">Attachments</dt>
                  <dd className="mt-1 space-y-2">
                    {files.map((f, i) => <AttachmentProof key={f.evidence_id} session={session} referralId={opened.referral_id} file={f} n={i + 1} />)}
                  </dd>
                </div>
              )}
            </dl>
            <p className="mt-4 border-t border-lilac-200 pt-3 text-[11px] text-muted">Anything not listed here was not shared with you. Do not ask her to repeat her story.</p>
          </section>

          <section className={card}>
            <h2 className="font-semibold">Conversation</h2>
            {thread.length ? <ul className="mt-4 space-y-2">{thread.map((m) => <ThreadEntry key={m.id} m={m} />)}</ul> : <p className="mt-3 text-[13px] text-muted">No messages yet.</p>}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-[12px] text-amber-950">
            <p className="font-semibold">Handling rules</p>
            <ul className="mt-2 list-disc space-y-1 pl-4">{opened.handling_rules.map((r) => <li key={r}>{r}</li>)}</ul>
          </section>

          {notice && <p role="status" className="rounded-lg bg-lilac-100 px-3 py-2 text-[12px] text-plum-900">{notice}</p>}

          <section className={card}>
            <h2 className="font-semibold">Update status</h2>
            <p className="mt-1 text-[12px] text-muted">She sees each step in Track My Request.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {nextSteps.map((s) => (
                <button key={s.status} disabled={meta?.status === s.status} onClick={() => act("/status", { status: s.status }, `Status set to ${s.label}.`)} className={`${btn.secondary} text-[12px] disabled:opacity-50`}>{s.label}</button>
              ))}
            </div>
          </section>

          <section className={card}>
            <h2 className="font-semibold">Send her a safe message</h2>
            <p className="mt-1 text-[12px] text-muted">Someone else may read her phone. Never mention violence, a report, police, or Mela.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {safeTemplates.map((t) => <button key={t} onClick={() => setMsg(t)} className="rounded-full bg-lilac-100 px-2.5 py-1 text-left text-[11px] hover:bg-lilac-200">{t}</button>)}
            </div>
            <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} maxLength={500} className={field} />
            <button disabled={!msg.trim()} onClick={async () => { if (await act("/messages", { text: msg.trim() }, "Message sent.")) setMsg(""); }} className={`${btn.primary} mt-2 w-full`}>Send message</button>
          </section>

          <section className={card}>
            <h2 className="font-semibold">Propose an appointment</h2>
            <label className="mt-3 block text-[12px] font-semibold">Type<input value={appt.appointment_type} onChange={(e) => setAppt({ ...appt, appointment_type: e.target.value })} placeholder="e.g. Confidential consultation" className={field} /></label>
            <label className="mt-3 block text-[12px] font-semibold">Date and time<input value={appt.proposed_datetime} onChange={(e) => setAppt({ ...appt, proposed_datetime: e.target.value })} placeholder="e.g. Tuesday, 10:00 AM" className={field} /></label>
            <label className="mt-3 block text-[12px] font-semibold">Where to arrive<input value={appt.location_arrival} onChange={(e) => setAppt({ ...appt, location_arrival: e.target.value })} placeholder="General area and private entrance only" className={field} /></label>
            <button disabled={!appt.appointment_type || !appt.proposed_datetime || !appt.location_arrival}
              onClick={async () => { if (await act("/appointment", appt, "Appointment proposed. She can confirm it in Track.")) setAppt({ appointment_type: "", proposed_datetime: "", location_arrival: "" }); }}
              className={`${btn.primary} mt-3 w-full`}>Propose appointment</button>
          </section>

          <section className={card}>
            <h2 className="font-semibold">Ask for optional information</h2>
            <p className="mt-1 text-[12px] text-muted">She may always decline. Ask only what you need.</p>
            <label className="mt-3 block text-[12px] font-semibold">What you need<input value={info.information_requested} onChange={(e) => setInfo({ ...info, information_requested: e.target.value })} className={field} /></label>
            <label className="mt-3 block text-[12px] font-semibold">Why<input value={info.purpose} onChange={(e) => setInfo({ ...info, purpose: e.target.value })} className={field} /></label>
            <button disabled={!info.information_requested || !info.purpose}
              onClick={async () => { if (await act("/info-requests", info, "Request sent. She can answer or decline.")) setInfo({ information_requested: "", purpose: "" }); }}
              className={`${btn.secondary} mt-3 w-full`}>Send request</button>
          </section>
        </aside>
      </div>
    </div>
  );
}

/** Open an attachment and prove, on this device, that it is exactly the file she recorded. */
function AttachmentProof({ session, referralId, file, n }: { session: HelperSession; referralId: string; file: { evidence_id: string; mime?: string; filename?: string }; n: number }) {
  const [state, setState] = useState<{ url?: string; verdict?: string; ok?: boolean; busy?: boolean }>({});
  const open = async () => {
    setState({ busy: true });
    try {
      const blob = await helperAttachment(session, referralId, file.evidence_id);
      const proof = await fetchProof(await sha256File(blob));
      const ok = proof.recorded && proof.chain.valid;
      setState({
        url: URL.createObjectURL(blob),
        ok,
        verdict: ok && proof.recorded_at ? `Unaltered since ${ethTime(proof.recorded_at)} • ledger record #${proof.entry?.seq}` : "Does not match the recorded fingerprint",
      });
    } catch {
      setState({ verdict: "This attachment could not be opened.", ok: false });
    }
  };
  const label = file.filename ?? `${file.mime?.startsWith("audio") ? "Voice note" : file.mime?.startsWith("video") ? "Video" : file.mime?.startsWith("image") ? "Photo" : "File"} ${n}`;
  return (
    <div className="rounded-lg border border-lilac-200 bg-lilac-50 p-3 text-[12px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">{label}</span>
        {!state.url && (
          <button onClick={open} disabled={state.busy} className="rounded-md border border-lilac-300 bg-white px-3 py-1 font-medium hover:border-plum-600">
            {state.busy ? "Opening…" : "Open and verify"}
          </button>
        )}
        {state.url && <a href={state.url} target="_blank" rel="noopener" className="font-medium text-plum-800 underline">View file</a>}
      </div>
      {state.verdict && (
        <p className={`mt-2 font-semibold ${state.ok ? "text-emerald-800" : "text-red-700"}`}>{state.ok ? "✓ " : "✗ "}{state.verdict}</p>
      )}
    </div>
  );
}

export function HelperCase() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<HelperSession | null | undefined>(undefined);
  useEffect(() => {
    const s = loadSession();
    queueMicrotask(() => setSession(s));
  }, []);
  return (
    <HelperShell institutionId={session?.institutionId} onSignOut={() => { clearSession(); setSession(null); }}>
      {session === undefined ? null : session ? (
        <Case session={session} id={id} />
      ) : (
        <div className="px-6 py-14 text-center">
          <p className="text-[13px] text-muted">Please sign in first.</p>
          <Link href="/helpers" className={`${btn.primary} mt-4`}>Sign in</Link>
        </div>
      )}
    </HelperShell>
  );
}
