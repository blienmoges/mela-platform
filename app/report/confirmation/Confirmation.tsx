"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle, Copy, Key } from "@/components/icons";
import { getInstitution } from "@/lib/institutions";
import { shortSupport } from "@/lib/report";
import { useReferrals } from "@/lib/referrals";
import { btn } from "../ui";

export function Confirmation() {
  const { lastCreated: referral, open, refresh } = useReferrals();
  const [copied, setCopied] = useState(false);
  const token = referral?.token;
  // Live receipt: show when a helper opens or accepts it, without reloading.
  useEffect(() => {
    if (!token) return;
    const t = setInterval(() => refresh(token).catch(() => undefined), 5000);
    return () => clearInterval(t);
  }, [token, refresh]);

  if (!referral) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="text-2xl font-bold">No referral in this session</h1>
        <p className="mt-2 text-sm text-muted">Mela does not save referrals on your device. Start a report, or track an existing referral with your token.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/report" className={btn.primary}>Report an Incident</Link>
          <Link href="/track" className={btn.secondary}>Track Referral</Link>
        </div>
      </div>
    );
  }

  if (referral.pending || referral.error) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="text-2xl font-bold">{referral.error ? "Your referral was not sent" : "Sending your referral securely…"}</h1>
        <p className="mt-2 text-sm text-muted">
          {referral.error ?? "Encrypting your information and sealing it for the institution you chose. This takes a few seconds."}
        </p>
        {referral.error && (
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/report" className={btn.primary}>Try again</Link>
          </div>
        )}
      </div>
    );
  }

  const inst = getInstitution(referral.institution);
  const done = referral.stage > 0 ? 4 : referral.openedAt ? 3 : 2;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(referral.token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <section className="rounded-2xl border border-lilac-200 bg-white p-7">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700"><CheckCircle width={20} height={20} /></span>
          <div>
            <p className="text-[11px] text-muted">Request Reference: {referral.ref}</p>
            <h1 className="text-2xl font-bold tracking-tight">Referral Confirmation</h1>
            <p className="text-[12px] text-muted">Sent securely. Only the institution you chose can open it, and you can withdraw it anytime with your token.</p>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-lilac-300 bg-lilac-200 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-plum-900/70">Private referral access token</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-2xl font-semibold tracking-[0.15em] text-plum-950">{referral.token}</p>
            <button onClick={copy} className="inline-flex items-center gap-1.5 rounded-md border border-lilac-300 bg-white px-3 py-1.5 text-[12px] font-medium hover:border-plum-600">
              <Copy width={13} height={13} /> {copied ? "Copied" : "Copy Token"}
            </button>
          </div>
          <p className="mt-2 text-[12px] text-plum-900/80">Keep this token private when safe to do so. Mela does not automatically save, email, or text this token.</p>
        </div>

        <dl className="mt-6 grid gap-4 border-y border-lilac-200 py-4 sm:grid-cols-3">
          <div>
            <dt className="text-[11px] text-muted">Receiving Institution</dt>
            <dd className="mt-0.5 text-[13px] font-semibold">{inst?.name ?? referral.institution}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted">Requested Assistance</dt>
            <dd className="mt-0.5 text-[13px] font-semibold">{referral.supports.map((s) => shortSupport[s]).join(", ") || "General support"}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted">Referral Status</dt>
            <dd className="mt-1"><span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">Delivered</span></dd>
          </div>
        </dl>

        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-[13px] font-semibold text-emerald-900">{`Delivered to ${inst?.name ?? referral.institution}`}</p>
          <p className="mt-1 text-[12px] text-emerald-900/80">
            It is now in their secure Mela inbox, which only their trained staff can open. When a helper opens it, accepts it or replies, you will see it in Track My Referral.
          </p>
          <ol className="mt-3 grid gap-2 text-[12px] sm:grid-cols-4">
            {["Sent by you", "In their inbox", "Opened by a helper", "Help arranged"].map((s, i) => (
              <li key={s} className={`rounded-md px-2.5 py-1.5 ${i < done ? "bg-emerald-600 font-medium text-white" : "bg-white text-muted"}`}>{i < done ? "✓ " : ""}{s}</li>
            ))}
          </ol>
          {referral.apiId && (
            <a
              href={`/helpers?institution=${encodeURIComponent(referral.institution)}&case=${encodeURIComponent(referral.apiId)}`}
              target="_blank"
              rel="noopener"
              className="mt-3 inline-block text-[12px] font-medium text-emerald-900 underline"
            >
              Demo: see it arrive in the helper&apos;s inbox →
            </a>
          )}
        </div>

        {referral.scope.files.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-plum-800/20 bg-lilac-100 p-4">
            <p className="text-[12px] text-plum-900">
              <strong>{`Your ${referral.scope.files.length === 1 ? "file is" : "files are"} now court-ready.`}</strong> Each one was sealed into a tamper-proof record the moment you sent it. A lawyer or court can check it is real and unchanged, without you having to prove anything.
            </p>
            <Link href="/track/proof" onClick={() => open(referral.ref)} className={btn.soft}>See your proof certificates</Link>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/track/status" onClick={() => open(referral.ref)} className={btn.primary}><Key width={14} height={14} /> Track My Referral</Link>
          <Link href="/support" className={btn.soft}>Explore Additional Support</Link>
          <Link href="/" className={btn.secondary}>Return Home</Link>
        </div>
      </section>
    </div>
  );
}
