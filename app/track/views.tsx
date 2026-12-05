"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Check, ChevronDown, EyeOff, Info, Send } from "@/components/icons";
import { btn, card } from "@/components/ui";
import { getInstitution } from "@/lib/institutions";
import { formatDuration, formatSize, supportTitle } from "@/lib/report";
import { fmtDate, useReferrals, type Referral, type SharedFile } from "@/lib/referrals";
import { ContactEditor } from "./ContactEditor";
import { BackToStatus, instName, PreviewBanner, RequireReferral, statusLabel, supportsText } from "./shared";

const nextMessageId = (r: Referral) => Math.max(0, ...r.messages.map((m) => m.id)) + 1;

/* ---------- M24B: Authorized information-sharing scope ---------- */

function SharedFileRow({ f, institution }: { f: SharedFile; institution: string }) {
  const [show, setShow] = useState(false);
  const meta = [f.kind, f.duration !== undefined ? formatDuration(f.duration) : formatSize(f.size), `Authorized for ${institution}`].join(" • ");
  return (
    <div className="rounded-xl border border-lilac-200 bg-lilac-50 p-3">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-lilac-200 text-plum-800"><EyeOff width={15} height={15} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold">{f.name}</span>
          <span className="block text-[11px] text-muted">{meta}</span>
        </span>
        {f.url ? (
          <button onClick={() => setShow((s) => !s)} className="rounded border border-lilac-200 bg-white px-3 py-1 text-[11px] font-medium hover:border-plum-600">
            {show ? "Hide Preview" : f.kind === "Audio" ? "Play Preview" : "Show Preview"}
          </button>
        ) : (
          <span className="text-[11px] text-muted">Sample file — no preview</span>
        )}
      </div>
      {show && f.url && (
        <div className="mt-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
          {f.kind === "Photo" && <img src={f.url} alt={f.name} className="max-h-64 rounded-md" />}
          {f.kind === "Audio" && <audio src={f.url} controls autoPlay className="w-full" />}
          {f.kind === "Video" && <video src={f.url} controls className="max-h-64 rounded-md" />}
        </div>
      )}
    </div>
  );
}

function Scope({ r }: { r: Referral }) {
  const name = instName(r);
  const context = [r.scope.incident.join(", "), r.scope.context].filter(Boolean).join(" • ");
  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <BackToStatus />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Authorized Information-Sharing Scope</h1>
      <p className="mt-1 text-[13px] text-muted">This view shows only what you previously authorized for <strong className="text-ink">{name}</strong> under {r.ref}.</p>
      <section className={`${card} mt-6`}>
        <dl className="grid gap-4 border-b border-lilac-200 pb-5 sm:grid-cols-2">
          <div><dt className="text-[11px] text-muted">Receiving Institution</dt><dd className="text-[13px] font-semibold">{name}</dd></div>
          <div><dt className="text-[11px] text-muted">Consent Date &amp; Purpose</dt><dd className="text-[13px]">{fmtDate(r.createdAt)} • {r.scope.purpose}</dd></div>
          <div><dt className="text-[11px] text-muted">Requested Assistance</dt><dd className="text-[13px]">{r.supports.map(supportTitle).join(", ") || "General support"}</dd></div>
          <div><dt className="text-[11px] text-muted">{r.kind === "report" ? "Incident Categories & Context" : "Context"}</dt><dd className="text-[13px]">{context || "None shared"}</dd></div>
        </dl>
        <h2 className="mt-5 font-semibold">{r.kind === "report" ? "Authorized Text Description" : "Your Note"}</h2>
        <p className="mt-2 rounded-xl border border-lilac-200 bg-lilac-50 p-4 text-[13px]">{r.scope.story ? `“${r.scope.story}”` : <span className="text-muted">No text shared.</span>}</p>
        {r.kind === "report" && (
          <>
            <h2 className="mt-5 font-semibold">Authorized Media Attachments (Previews Hidden by Default)</h2>
            <div className="mt-2 space-y-2">
              {r.scope.files.length ? r.scope.files.map((f) => <SharedFileRow key={f.name} f={f} institution={name} />) : <p className="text-[12px] text-muted">No attachments were authorized.</p>}
            </div>
            <p className="mt-3 text-[12px] text-muted">
              {r.scope.excluded > 0 ? `${r.scope.excluded} excluded item${r.scope.excluded > 1 ? "s" : ""} (such as unselected photos) ${r.scope.excluded > 1 ? "are" : "is"} not shown or shared with this institution.` : "Excluded items are never shown or shared with this institution."}
            </p>
          </>
        )}
        {r.contact.phone && <p className="mt-3 text-[12px] text-muted">Safe contact: {r.contact.method} • {r.contact.time}</p>}
      </section>
    </div>
  );
}

/* ---------- M24C: Provider follow-up ---------- */

function Updates({ r }: { r: Referral }) {
  const { patch } = useReferrals();
  const updated = r.stageAt[r.stageAt.length - 1];
  const appt = r.appointment ? (r.appointment.confirmed ? `Confirmed • ${r.appointment.proposed}` : `Proposed • ${r.appointment.proposed}`) : "Pending institutional confirmation";
  const info = !r.infoRequest ? "No information requested" : r.infoRequest.status === "open" ? "Optional • Review before sharing" : r.infoRequest.status === "answered" ? "Response shared" : "Declined";
  const tile = "flex items-center justify-between gap-3 rounded-xl border border-lilac-200 bg-lilac-50 p-4 hover:border-plum-600";

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <PreviewBanner r={r} />
      <BackToStatus />
      <p className="mt-4 font-mono text-[11px] text-muted">{r.ref} • {instName(r)}</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Private Follow-up &amp; Structured Updates</h1>
        <span className="rounded-full bg-lilac-200 px-3 py-1 text-[11px] text-plum-800">Only you and the centre see these messages • No SMS or calls are sent</span>
      </div>
      <section className={`${card} mt-6`}>
        <div className="flex items-center justify-between border-b border-lilac-200 pb-3">
          <h2 className="font-semibold">Structured Provider Guidance</h2>
          <span className="text-[11px] text-muted">Updated {fmtDate(updated)}</span>
        </div>
        <p className="mt-4 text-[14px]">
          When connected to a participating institution, authorized intake staff can post structured next-step guidance, appointment options, or optional information requests here. Mela never sends unsolicited SMS or email alerts.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link href="/track/appointment" className={tile}>
            <span><span className="block text-[11px] font-medium text-plum-800">Next Steps &amp; Appointments</span><span className="block text-[13px]">{appt}</span></span>
            <ArrowRight width={15} height={15} className="text-plum-800" />
          </Link>
          <Link href="/track/info-request" className={tile}>
            <span><span className="block text-[11px] font-medium text-plum-800">Additional Information Request</span><span className="block text-[13px]">{info}</span></span>
            <ArrowRight width={15} height={15} className="text-plum-800" />
          </Link>
        </div>
        <div className="mt-5 flex flex-wrap gap-3 border-t border-lilac-200 pt-5">
          <button onClick={() => patch(r.ref, (x) => ({ ...x, updateAcknowledged: true }))} disabled={r.updateAcknowledged} className={btn.primary}>
            {r.updateAcknowledged ? <><Check width={14} height={14} /> Update Acknowledged</> : "Acknowledge Update"}
          </button>
          <Link href={`/support/${r.institution}`} className={btn.secondary}>View Institution Contact Options</Link>
        </div>
      </section>
    </div>
  );
}

/* ---------- M24D: Additional information request ---------- */

function InfoRequest({ r }: { r: Referral }) {
  const router = useRouter();
  const { patch } = useReferrals();
  const [response, setResponse] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [consent, setConsent] = useState(false);
  const req = r.infoRequest;
  const name = instName(r);

  if (!req || req.status !== "open") {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <BackToStatus />
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Additional Information Request</h1>
        <section className={`${card} mt-6 text-[13px]`}>
          {!req && "The centre has not requested any additional information."}
          {req?.status === "answered" && <>You shared: <span className="mt-2 block rounded-lg bg-lilac-50 p-3">&ldquo;{req.response}&rdquo;</span></>}
          {req?.status === "declined" && "You declined this request. Nothing was shared, and your request continues as normal."}
        </section>
      </div>
    );
  }

  const share = () => {
    const now = Date.now();
    patch(r.ref, (x) => ({
      ...x,
      infoRequest: { ...req, status: "answered", response: response.trim() },
      messages: [{ id: nextMessageId(x), from: "you", at: now, text: response.trim() }, ...x.messages],
    }));
    router.push("/track/status");
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <PreviewBanner r={r} />
      <BackToStatus />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Additional Information Request</h1>
      <p className="mt-1 text-[13px] text-muted">Review what the institution requested. Responding is optional, and nothing is shared until you explicitly authorize it.</p>
      <section className={`${card} mt-6`}>
        <dl className="grid gap-4 border-b border-lilac-200 pb-5 sm:grid-cols-2">
          <div><dt className="text-[11px] text-muted">Requesting Institution</dt><dd className="text-[13px] font-semibold">{name}</dd></div>
          <div><dt className="text-[11px] text-muted">Requirement Level</dt><dd className="text-[13px] font-medium text-plum-800">Optional — You may decline or skip</dd></div>
          <div><dt className="text-[11px] text-muted">Information Requested</dt><dd className="text-[13px]">{req.requested}</dd></div>
          <div><dt className="text-[11px] text-muted">Purpose</dt><dd className="text-[13px]">{req.purpose}</dd></div>
        </dl>
        {!reviewing ? (
          <>
            <label className="mt-5 block">
              <span className="text-[12px] font-semibold">Optional response (if you choose to provide information)</span>
              <textarea value={response} onChange={(e) => setResponse(e.target.value)} rows={4} placeholder="Write your response here, or leave blank to decline..." className="mt-2 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none" />
            </label>
            <div className="mt-4 flex flex-wrap justify-between gap-3 border-t border-lilac-200 pt-4">
              <button onClick={() => { patch(r.ref, (x) => ({ ...x, infoRequest: { ...req, status: "declined" } })); router.push("/track/status"); }} className={btn.secondary}>Decline / Skip</button>
              <button onClick={() => { setConsent(false); setReviewing(true); }} disabled={!response.trim()} className={btn.primary}>Review &amp; Authorize Sharing <ArrowRight width={14} height={14} /></button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-5 text-[12px] font-semibold">You are about to share only this text with {name}:</p>
            <p className="mt-2 rounded-xl border border-lilac-200 bg-lilac-50 p-4 text-[13px]">&ldquo;{response.trim()}&rdquo;</p>
            <label className="mt-4 flex items-start gap-3 rounded-xl border border-lilac-200 bg-lilac-50 p-4 text-[13px]">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-plum-800" />
              I authorize sharing this response with {name}.
            </label>
            <div className="mt-4 flex flex-wrap justify-between gap-3 border-t border-lilac-200 pt-4">
              <button onClick={() => setReviewing(false)} className={btn.secondary}>Edit Response</button>
              <button onClick={share} disabled={!consent} className={btn.primary}>Share Response <Send width={14} height={14} /></button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/* ---------- M24E: Appointment and next steps ---------- */

function Appointment({ r }: { r: Referral }) {
  const { patch } = useReferrals();
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState(false);
  const [sent, setSent] = useState(false);
  const a = r.appointment;
  const current = !a ? 0 : a.confirmed ? 2 : 1;
  const steps = [
    { title: "Centre reviews request", text: `${instName(r)} checks intake availability (usually within 24 hours).` },
    { title: "Time & place confirmed", text: "Your confirmed date, time, and private entrance instructions appear below." },
    { title: "Attend on your terms", text: "No ID or police report is required. You can reschedule or withdraw anytime." },
  ];

  const sendNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    const now = Date.now();
    patch(r.ref, (x) => ({ ...x, messages: [{ id: nextMessageId(x), from: "you", at: now, text: note.trim() }, ...x.messages] }));
    setNote("");
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <PreviewBanner r={r} />
      <BackToStatus />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Appointment &amp; Next Steps</h1>
          <p className="mt-1 text-[13px] text-muted">Here is what happens next and how you can safely communicate with the centre.</p>
        </div>
        <span className="rounded-full bg-lilac-200 px-3 py-1 text-[11px] font-medium text-plum-800">{statusLabel(r)}</span>
      </div>

      <section className={`${card} mt-6`}>
        <h2 className="font-semibold">What happens next</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className={`rounded-xl border p-4 ${i === current ? "border-plum-700 bg-lilac-100" : "border-lilac-200 bg-lilac-50"}`}>
              <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-semibold ${i === current ? "bg-plum-800 text-white" : i < current ? "bg-emerald-50 text-emerald-700" : "bg-lilac-200 text-plum-800"}`}>
                {i < current ? <Check width={12} height={12} /> : i + 1}
              </span>
              <p className="mt-3 text-[13px] font-semibold">{s.title}</p>
              <p className="mt-1 text-[12px] text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={`${card} mt-5`}>
        {a ? (
          <dl className="grid gap-5 sm:grid-cols-2">
            <div><dt className="text-[11px] text-muted">Institution Name</dt><dd className="font-semibold">{instName(r)}</dd></div>
            <div><dt className="text-[11px] text-muted">Appointment Type</dt><dd className="font-semibold">{a.type}</dd></div>
            <div><dt className="text-[11px] text-muted">Proposed Date &amp; Time</dt><dd className="text-[13px]">{a.proposed} {a.confirmed ? <span className="font-medium text-emerald-700">(confirmed)</span> : "(awaiting your confirmation)"}</dd></div>
            <div><dt className="text-[11px] text-muted">Location &amp; Arrival</dt><dd className="text-[13px]">{a.location} (shelter addresses are never shown publicly)</dd></div>
            <div><dt className="text-[11px] text-muted">Centre Desk Phone &amp; Hours</dt><dd className="text-[13px]">Shared by the centre with your appointment</dd></div>
            <div><dt className="text-[11px] text-muted">Before Attending</dt><dd className="text-[13px]">No identity document or police report is required to seek initial healthcare guidance.</dd></div>
          </dl>
        ) : (
          <p className="flex gap-2 text-[13px] text-muted"><Info width={15} height={15} className="mt-0.5 shrink-0" /> The centre has not proposed an appointment yet. When it does, the time and arrival details will appear here.</p>
        )}
      </section>

      <section className={`${card} mt-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">How to communicate with the institution</h2>
            <p className="text-[12px] text-muted">Send a short, safely worded note here, or update how the centre contacts you.</p>
          </div>
          <Link href="/track/status#messages" className={`${btn.soft} px-3 py-2 text-[12px]`}>Read Centre Messages</Link>
        </div>
        <form onSubmit={sendNote} className="mt-4">
          <label htmlFor="note" className="text-[12px] font-semibold">Send a safely worded message (e.g. confirm time, ask to reschedule, or share safe hours)</label>
          <div className="mt-2 flex gap-2">
            <input id="note" value={note} onChange={(e) => { setNote(e.target.value); setSent(false); }} placeholder="e.g. Tomorrow at 10:00 AM works for me, please use SMS only." className="min-w-0 flex-1 rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none" />
            <button type="submit" disabled={!note.trim()} className={btn.primary}>Send Safe Note <Send width={14} height={14} /></button>
          </div>
          {sent && <p role="status" className="mt-2 text-[12px] text-emerald-700">Note added to your request messages.</p>}
        </form>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-lilac-200 pt-5">
          <div className="flex flex-wrap gap-3">
            <button onClick={() => patch(r.ref, (x) => (x.appointment ? { ...x, appointment: { ...x.appointment, confirmed: true } } : x))} disabled={!a || a.confirmed} className={btn.primary}>
              {a?.confirmed ? <><Check width={14} height={14} /> Appointment Confirmed</> : "Confirm This Appointment"}
            </button>
            <button onClick={() => setEditing((e) => !e)} aria-expanded={editing} className={btn.secondary}>Change Safe Contact</button>
          </div>
          <Link href="/support" className="text-[12px] font-medium text-plum-800 hover:underline">Choose Another Centre</Link>
        </div>
        {editing && <ContactEditor r={r} onDone={() => setEditing(false)} />}
      </section>
    </div>
  );
}

/* ---------- M25: Withdraw ---------- */

const reasons = ["Prefer not to specify", "I found support elsewhere", "I no longer need this support", "I am not ready right now", "I am concerned about my safety or privacy", "Other"];

function Withdraw({ r }: { r: Referral }) {
  const router = useRouter();
  const { patch } = useReferrals();
  const [reason, setReason] = useState(reasons[0]);
  const [other, setOther] = useState("");
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <section className={card}>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-red-700">Withdraw request</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Withdraw your support request?</h1>
        <p className="mt-2 text-[13px] text-muted">Withdrawing stops any further follow-up or appointment scheduling from this request. You can always send a new request later if you need to.</p>
        <dl className="mt-5 grid gap-4 rounded-xl border border-lilac-200 bg-lilac-50 p-4 sm:grid-cols-3">
          <div><dt className="text-[11px] text-muted">Request Reference</dt><dd className="text-[13px] font-semibold">{r.ref}</dd></div>
          <div><dt className="text-[11px] text-muted">Support Centre</dt><dd className="text-[13px] font-semibold">{instName(r)}</dd></div>
          <div><dt className="text-[11px] text-muted">Current Step</dt><dd className="text-[13px] font-semibold">{statusLabel(r)}</dd></div>
        </dl>
        <label className="mt-5 block">
          <span className="text-[12px] font-semibold">Optional reason (you do not need to explain)</span>
          <span className="relative mt-1.5 block">
            <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full appearance-none rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 pr-8 text-[13px] focus:border-plum-600 focus:outline-none">
              {reasons.map((x) => <option key={x}>{x}</option>)}
            </select>
            <ChevronDown width={14} height={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
          </span>
        </label>
        {reason === "Other" && (
          <label className="mt-3 block">
            <span className="text-[12px] font-semibold">Tell us more (optional)</span>
            <input value={other} onChange={(e) => setOther(e.target.value)} maxLength={120} autoComplete="off" className="mt-1.5 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none" />
          </label>
        )}
        {r.stage === 0 && <p className="mt-3 text-[12px] text-muted">Note: withdrawal cannot automatically erase records an institution has already received.</p>}
        <div className="mt-5 flex justify-between gap-3 border-t border-lilac-200 pt-5">
          <Link href="/track/status" className={btn.secondary}>Keep Request</Link>
          <button
            onClick={() => {
              const now = Date.now();
              // "Other" text is sent as the reason; if it is her danger word, the backend keeps help going quietly.
              const why = reason === "Other" && other.trim() ? other.trim() : reason;
              patch(r.ref, (x) => ({ ...x, withdrawnAt: now, withdrawReason: why }));
              router.push("/track/withdrawn");
            }}
            className={btn.danger}
          >
            Confirm Withdrawal <Check width={14} height={14} />
          </button>
        </div>
      </section>
    </div>
  );
}

/* ---------- M26: Withdrawn ---------- */

function Withdrawn({ r }: { r: Referral }) {
  if (!r.withdrawnAt) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-12 text-center">
        <p className="text-[13px] text-muted">This request is still active.</p>
        <Link href="/track/status" className={`${btn.primary} mt-4`}>View Request Status</Link>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <section className={card}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] text-muted">{r.ref} • Withdrawn {fmtDate(r.withdrawnAt)}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Request Withdrawn</h1>
          </div>
          <span className="rounded-full bg-lilac-200 px-3 py-1 text-[11px] font-medium text-plum-800">Withdrawn</span>
        </div>
        <div className="mt-5 rounded-xl border border-lilac-200 bg-lilac-50 p-4">
          <h2 className="font-semibold">What happens next</h2>
          <p className="mt-1 text-[13px] text-muted">Your request has been withdrawn and the centre will not schedule an appointment or contact you about it. You are welcome to start a new request anytime.</p>
        </div>
        <div className="mt-5 flex flex-wrap gap-3 border-t border-lilac-200 pt-5">
          <Link href="/support" className={btn.primary}>Browse Support Directory</Link>
          <Link href="/report" className={btn.soft}>Request Other Assistance</Link>
          <Link href="/" className={btn.secondary}>Return Home</Link>
        </div>
      </section>
    </div>
  );
}

/* ---------- M27A: Multiple requests ---------- */

export function RequestsList() {
  const router = useRouter();
  const { referrals, open } = useReferrals();
  const mine = referrals.filter((r) => !r.demo);
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-bold tracking-tight">Your Independently Authorized Requests</h1>
      <p className="mt-1 max-w-3xl text-[13px] text-muted">Each referral is authorized separately. Mela never automatically links separate records or shares information between institutions without your consent.</p>
      {mine.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-lilac-300 bg-white p-10 text-center text-[13px] text-muted">
          No requests in this browser session. Requests are not stored on your device — use your private access code on{" "}
          <Link href="/track" className="font-medium text-plum-800 underline">Track My Request</Link>.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {mine.map((r) => (
            <article key={r.ref} className={card}>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-lilac-200 px-2.5 py-0.5 text-[11px] font-medium text-plum-800">{getInstitution(r.institution)?.category}</span>
                <span className="font-mono text-[11px] text-muted">{r.ref}</span>
              </div>
              <h2 className="mt-3 font-semibold">{instName(r)}</h2>
              <p className="mt-1 text-[12px] text-muted">Status: {statusLabel(r)} • Updated {fmtDate(r.withdrawnAt ?? r.stageAt[r.stageAt.length - 1])}</p>
              <p className="text-[12px] text-muted">{r.kind === "report" ? "Incident referral" : "Assistance request"} • {supportsText(r)}</p>
              <button
                onClick={() => { open(r.ref); router.push(r.withdrawnAt ? "/track/withdrawn" : "/track/status"); }}
                className={`${btn.primary} mt-4 px-4 py-2 text-[12px]`}
              >
                View Details
              </button>
            </article>
          ))}
        </div>
      )}
      <p className="mt-6 text-[11px] text-muted">Listed only for this browser tab. Closing or refreshing it clears this list — keep your access codes to return later.</p>
    </div>
  );
}

export const ScopeView = () => <RequireReferral>{(r) => <Scope r={r} />}</RequireReferral>;
export const UpdatesView = () => <RequireReferral>{(r) => <Updates r={r} />}</RequireReferral>;
export const InfoRequestView = () => <RequireReferral>{(r) => <InfoRequest r={r} />}</RequireReferral>;
export const AppointmentView = () => <RequireReferral>{(r) => <Appointment r={r} />}</RequireReferral>;
export const WithdrawView = () => <RequireReferral>{(r) => <Withdraw r={r} />}</RequireReferral>;
export const WithdrawnView = () => <RequireReferral allowWithdrawn>{(r) => <Withdrawn r={r} />}</RequireReferral>;
