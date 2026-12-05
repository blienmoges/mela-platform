"use client";

import Link from "next/link";
import { useState } from "react";
import { Calendar, CheckCircle, Lock, Pencil, Route, Sparkle, XCircle } from "@/components/icons";
import { btn, card } from "@/components/ui";
import { fmtDateTime, stageLabels, useReferrals, type Referral } from "@/lib/referrals";
import { ContactEditor } from "../ContactEditor";
import { DangerWord, DidYouGetHelp } from "../SafetyTools";
import { instName, PreviewBanner, RequireReferral, statusLabel, supportsText } from "../shared";

const stageText = (r: Referral) => [
  r.stage > 0
    ? "Your request was safely sent to your chosen support centre."
    : "Your request was safely sent to your chosen support centre. It is waiting to be reviewed.",
  "A coordinator at the centre has reviewed and accepted your request.",
  r.appointment?.confirmed
    ? "You confirmed the proposed appointment. The centre will meet you at the agreed time."
    : "The centre is preparing a private time and will reach out using your chosen contact method.",
  "Ongoing care, counselling, or additional support arranged with you after your visit.",
];

function Overview({ r }: { r: Referral }) {
  const { simulateNext } = useReferrals();
  const [editing, setEditing] = useState(false);
  const texts = stageText(r);
  const labels = [r.stage > 0 ? "Request sent" : stageLabels[0], ...stageLabels.slice(1)];

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <PreviewBanner r={r} />
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <section className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] text-muted">Request Reference: {r.ref}</p>
                <h1 className="text-2xl font-bold tracking-tight">Track My Request</h1>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lilac-200 px-3 py-1 text-[11px] font-medium text-plum-800">
                <Calendar width={12} height={12} /> {statusLabel(r)}
              </span>
            </div>
            <dl className="mt-4 grid gap-4 border-t border-lilac-200 pt-4 sm:grid-cols-2">
              <div><dt className="text-[11px] text-muted">Support Centre</dt><dd className="text-[13px] font-semibold">{instName(r)}</dd></div>
              <div><dt className="text-[11px] text-muted">Requested Support</dt><dd className="text-[13px] font-semibold">{supportsText(r)}</dd></div>
            </dl>
          </section>

          <section className={card}>
            <h2 className="text-lg font-semibold">Request Progress</h2>
            <ol className="mt-4 divide-y divide-lilac-200">
              {labels.map((label, i) => {
                const done = i < r.stage || (i === r.stage && i === 3);
                const current = i === r.stage && i < 3;
                const at = r.stageAt[i];
                return (
                  <li key={label} className="flex gap-3 py-3">
                    <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${current ? "bg-plum-800 text-white" : done ? "bg-emerald-50 text-emerald-700" : "bg-lilac-100 text-plum-700"}`}>
                      {current ? <Calendar width={13} height={13} /> : done ? <CheckCircle width={14} height={14} /> : <Route width={13} height={13} />}
                    </span>
                    <span className="flex-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className={`font-semibold ${current ? "text-plum-800" : i > r.stage ? "text-ink/70" : ""}`}>{label}</span>
                        <span className="text-[11px] text-muted">{current ? "Current step" : at && i <= r.stage ? fmtDateTime(at) : ""}</span>
                      </span>
                      <span className="mt-0.5 block text-[12px] text-muted">{texts[i]}</span>
                      {i === 2 && r.stage >= 2 && (
                        <span className="mt-2 flex flex-wrap gap-3 text-[12px] font-medium text-plum-800">
                          <Link href="/track/appointment" className="hover:underline">Appointment &amp; next steps →</Link>
                          {r.infoRequest?.status === "open" && <Link href="/track/info-request" className="hover:underline">Respond to information request →</Link>}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          <section id="messages" className={`${card} scroll-mt-24`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Messages from the Centre</h2>
              <span className="inline-flex items-center gap-1 text-[11px] text-muted"><Lock width={11} height={11} /> Safely worded</span>
            </div>
            {r.messages.length === 0 ? (
              <p className="mt-3 text-[12px] text-muted">No messages yet. Messages from the centre will appear here — Mela never sends SMS or email.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {r.messages.map((m, i) => (
                  <li key={m.id} className={`rounded-xl p-4 ${m.from === "you" ? "ml-8 border border-lilac-200 bg-white" : i === 0 ? "bg-lilac-200" : "border border-lilac-200 bg-lilac-50"}`}>
                    <div className="flex justify-between gap-2 text-[11px]">
                      <span className="font-medium text-plum-900">{m.from === "you" ? "You" : "Support Coordinator"}{m.simulated && " (simulated)"}</span>
                      <span className="text-muted">{fmtDateTime(m.at)}</span>
                    </div>
                    <p className="mt-1 text-[13px]">&ldquo;{m.text}&rdquo;</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          {r.stage === 3 && <DidYouGetHelp r={r} />}
          <section className={card}>
            <h2 className="font-semibold">Manage Your Request</h2>
            <p className="mt-2 text-[12px] text-muted">You are in control. Update how the centre reaches you, or withdraw your request at any time.</p>
            <button onClick={() => setEditing((e) => !e)} aria-expanded={editing} className={`${btn.primary} mt-4 w-full`}><Pencil width={14} height={14} /> Change contact</button>
            {editing && <ContactEditor r={r} onDone={() => setEditing(false)} />}
            <Link href="/track/withdraw" className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-lilac-200 bg-white px-4 py-2.5 text-[13px] font-medium text-red-700 hover:border-red-300">
              <XCircle width={14} height={14} /> Withdraw request
            </Link>
            <ul className="mt-4 space-y-1.5 border-t border-lilac-200 pt-4 text-[12px] font-medium text-plum-800">
              <li><Link href="/track/scope" className="hover:underline">What you authorized to share →</Link></li>
              <li><Link href="/track/updates" className="hover:underline">Provider follow-up &amp; updates →</Link></li>
              <li><Link href="/track/appointment" className="hover:underline">Appointment &amp; next steps →</Link></li>
              <li><Link href="/track/requests" className="hover:underline">All requests from this session →</Link></li>
              <li><Link href="/track/proof" className="hover:underline">Court-ready proof for your files →</Link></li>
            </ul>
          </section>
          <DangerWord r={r} />
          <section className={card}>
            <h2 className="font-semibold">Centre Details</h2>
            <p className="mt-2 text-[12px] text-muted">{instName(r)}</p>
            <Link href={`/support/${r.institution}`} className="mt-3 inline-block text-[12px] font-medium text-plum-800 hover:underline">View centre information →</Link>
          </section>
          {r.apiId && r.stage < 3 && (
            <section className="rounded-2xl border border-dashed border-amber-300 bg-amber-50 p-5">
              <h2 className="text-[13px] font-semibold text-amber-900">Demo: the helper&apos;s side</h2>
              <p className="mt-1 text-[12px] text-amber-900/80">
                {`Your referral is in ${instName(r)}'s Helper Portal. Open it as their staff, reply or change the status, and watch this page update.`}
              </p>
              <a
                href={`/helpers?institution=${encodeURIComponent(r.institution)}&case=${encodeURIComponent(r.apiId)}`}
                target="_blank"
                rel="noopener"
                className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-amber-400 bg-white px-3 py-2 text-[12px] font-medium text-amber-900 hover:bg-amber-100"
              >
                Open in the Helper Portal →
              </a>
              <button onClick={() => simulateNext(r.ref)} className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-900/80 hover:underline">
                <Sparkle width={12} height={12} /> Or let Mela simulate the next update
              </button>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

export function StatusOverview() {
  return <RequireReferral>{(r) => <Overview r={r} />}</RequireReferral>;
}
