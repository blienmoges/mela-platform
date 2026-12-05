"use client";

import Link from "next/link";
import { use, useState } from "react";
import { ArrowLeft, CheckCircle, XCircle } from "@/components/icons";
import { btn } from "@/components/ui";
import { useAdmin } from "@/lib/admin";
import { fmtDate } from "@/lib/referrals";
import { StatusBadge } from "./Approvals";

export function PartnerDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { applications, decide } = useAdmin();
  const a = applications.find((x) => x.id === id);
  const [note, setNote] = useState("");

  const back = (
    <Link href="/admin/partners" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-plum-800 hover:underline">
      <ArrowLeft width={13} height={13} /> Back to Partner Approvals
    </Link>
  );

  if (!a) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-10">
        {back}
        <p className="mt-6 rounded-2xl border border-lilac-200 bg-white p-8 text-center text-sm text-muted">Application not found.</p>
      </div>
    );
  }

  const publicHref = a.directorySlug ? `/support/${a.directorySlug}` : `/support/partner/${a.institutionId ?? a.id}`;
  const field = (label: string, value: string) => (
    <div>
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className="text-[13px] font-semibold">{value || "Not yet confirmed"}</dd>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      {back}
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <section className="rounded-2xl border border-lilac-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] text-muted">Application ID: {a.id} • {a.submittedAt ? `Submitted ${fmtDate(a.submittedAt)}` : "Listed in the verified directory"}</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight">{a.name}</h1>
            </div>
            {a.status === "pending" ? <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-medium text-amber-800">Pending Review</span> : <StatusBadge status={a.status} />}
          </div>
          <dl className="mt-5 grid gap-4 border-y border-lilac-200 py-5 sm:grid-cols-2">
            {field("Support Category", a.category)}
            {field("City", a.city)}
            {field("Region", a.region)}
            {field("Contact Phone", a.phone)}
            {field("Contact Email", a.email)}
            {field("Registration / License No.", a.license)}
            {field("Languages Supported", a.languages)}
          </dl>
          <h2 className="mt-5 font-semibold">Services Description</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">{a.services}</p>
          {a.sample && <p className="mt-4 text-[11px] text-amber-800">Sample application — contact details are placeholders.</p>}
        </section>

        <aside className="rounded-2xl border border-lilac-200 bg-white p-6">
          <h2 className="font-semibold">Approval Decision</h2>
          {a.status === "pending" ? (
            <>
              <p className="mt-2 text-[12px] text-muted">Approving this organization will publish it to the public Support Directory.</p>
              <label className="mt-4 block text-[12px] font-semibold">
                Internal Note (optional)
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="e.g., License verified by phone..." className="mt-1.5 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2 text-[13px] focus:border-plum-600 focus:outline-none" />
              </label>
              <button onClick={() => decide(a.id, "approved", note)} className={`${btn.primary} mt-4 w-full`}><CheckCircle width={14} height={14} /> Approve Partner</button>
              <button onClick={() => decide(a.id, "declined", note)} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-lilac-200 px-4 py-2.5 text-[13px] font-medium text-red-700 hover:border-red-300">
                <XCircle width={14} height={14} /> Decline Application
              </button>
            </>
          ) : (
            <>
              <p className="mt-2 text-[13px]">
                {a.status === "approved" ? "Approved" : "Declined"}{a.decidedAt ? ` on ${fmtDate(a.decidedAt)}` : ""}.
              </p>
              {a.note && <p className="mt-2 rounded-lg bg-lilac-50 p-3 text-[12px] text-muted">Note: {a.note}</p>}
              {a.status === "approved" && <Link href={publicHref} className={`${btn.secondary} mt-4 w-full`}>View in Public Directory</Link>}
              {!a.directorySlug && a.status === "declined" && (
                <button onClick={() => decide(a.id, "pending")} className="mt-2 w-full text-[12px] font-medium text-plum-800 hover:underline">
                  Return to pending review
                </button>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
