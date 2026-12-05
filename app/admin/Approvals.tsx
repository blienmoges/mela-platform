"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CheckCircle, Hourglass, Search } from "@/components/icons";
import { shortCategory, useAdmin, type Application, type PartnerStatus } from "@/lib/admin";
import { fmtDate } from "@/lib/referrals";

export function StatusBadge({ status }: { status: PartnerStatus }) {
  const cls = { pending: "bg-amber-100 text-amber-800", approved: "bg-emerald-50 text-emerald-700", declined: "bg-red-50 text-red-700" }[status];
  const label = { pending: "Pending", approved: "Approved", declined: "Declined" }[status];
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${cls}`}>{label}</span>;
}

function PauseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M10 9v6M14 9v6" /></svg>
  );
}

type Filter = "all" | PartnerStatus;

export function Approvals() {
  const { applications, decide } = useAdmin();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c = { all: applications.length, pending: 0, approved: 0, declined: 0 };
    applications.forEach((a) => c[a.status]++);
    return c;
  }, [applications]);

  const rows = applications.filter((a) => {
    if (filter !== "all" && a.status !== filter) return false;
    const q = query.trim().toLowerCase();
    return !q || `${a.name} ${a.email} ${a.city} ${a.region} ${a.category}`.toLowerCase().includes(q);
  });

  const stat = (label: string, n: number, icon: React.ReactNode, tone: string) => (
    <div className="flex items-center justify-between rounded-2xl border border-lilac-200 bg-white p-5">
      <div>
        <p className="text-[12px] text-muted">{label}</p>
        <p className="mt-1 text-3xl font-bold text-plum-900">{n}</p>
      </div>
      <span className={`grid h-10 w-10 place-items-center rounded-full ${tone}`}>{icon}</span>
    </div>
  );

  const tabs: [Filter, string][] = [["all", "All"], ["pending", "Pending"], ["approved", "Approved"], ...(counts.declined ? [["declined", "Declined"] as [Filter, string]] : [])];

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Supporting Organizations</h1>
      <p className="mt-1 text-[13px] text-muted">Review and approve partner companies before they appear in the public Support Directory.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {stat("Pending Approval", counts.pending, <Hourglass width={16} height={16} />, "bg-amber-100 text-amber-800")}
        {stat("Approved Partners", counts.approved, <CheckCircle width={16} height={16} />, "bg-emerald-50 text-emerald-700")}
        {stat("Declined / On Hold", counts.declined, <PauseIcon />, "bg-lilac-200 text-plum-800")}
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border border-lilac-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div role="tablist" aria-label="Filter by status" className="flex gap-2">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`rounded-full px-3 py-1.5 text-[12px] font-medium ${filter === key ? "bg-plum-800 text-white" : "bg-lilac-100 text-plum-900 hover:bg-lilac-200"}`}
              >
                {label} ({counts[key]})
              </button>
            ))}
          </div>
          <label className="relative">
            <span className="sr-only">Search organization</span>
            <Search width={14} height={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search organization..." className="w-64 rounded-md border border-lilac-200 bg-lilac-50 py-2 pl-8 pr-3 text-[13px] focus:border-plum-600 focus:outline-none" />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-[13px]">
            <thead className="bg-lilac-100 text-[11px] text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Organization</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lilac-200">
              {rows.map((a: Application) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/partners/${a.id}`} className="font-medium text-plum-800 hover:underline">{a.name}</Link>
                    <span className="block text-[12px] text-muted">{a.email || "Contact details not yet confirmed"}</span>
                  </td>
                  <td className="px-4 py-3">{shortCategory(a.category)}</td>
                  <td className="px-4 py-3">{a.city.split(" (")[0]}{a.region ? ` • ${a.region}` : ""}</td>
                  <td className="px-4 py-3">{a.submittedAt ? fmtDate(a.submittedAt) : "Directory listing"}</td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {a.status === "pending" && (
                        <>
                          <button onClick={() => decide(a.id, "approved")} className="rounded-md bg-plum-800 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-plum-900">Approve</button>
                          <button onClick={() => decide(a.id, "declined")} className="rounded-md border border-lilac-200 px-3 py-1.5 text-[12px] font-medium text-red-700 hover:border-red-300">Decline</button>
                        </>
                      )}
                      <Link href={`/admin/partners/${a.id}`} className="rounded-md border border-lilac-200 px-3 py-1.5 text-[12px] font-medium hover:border-plum-600">Details</Link>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No organizations match.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <p className="mt-3 text-[11px] text-muted">Pending applications marked as samples use placeholder contact details. Approved partners appear in the public Support Directory immediately.</p>
    </div>
  );
}
