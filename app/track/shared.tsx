"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Info, Lock } from "@/components/icons";
import { btn } from "@/components/ui";
import { getInstitution } from "@/lib/institutions";
import { shortSupport } from "@/lib/report";
import { useReferrals, type Referral } from "@/lib/referrals";

export { AccessStateCard, LostTokenCard, accessStates, type AccessState } from "./states";
import { AccessStateCard } from "./states";

export function statusLabel(r: Referral) {
  if (r.withdrawnAt) return "Withdrawn";
  if (r.stage === 0) return r.kind === "report" ? "Awaiting transmission (Preview)" : "Assistance Request Recorded";
  if (r.stage === 1) return "Accepted by the centre";
  if (r.stage === 2) return r.appointment?.confirmed ? "Appointment confirmed" : "Appointment being arranged";
  return "Follow-up and next services";
}

export const supportsText = (r: Referral) => r.supports.map((s) => shortSupport[s]).join(", ") || "General support";
export const instName = (r: Referral) => getInstitution(r.institution)?.name ?? r.institution;

export function BackToStatus() {
  return (
    <Link href="/track/status" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-plum-800 hover:underline">
      <ArrowLeft width={13} height={13} /> Back to Referral Status
    </Link>
  );
}

export function PreviewBanner({ r }: { r: Referral }) {
  if (!r.demo && !r.simulated) return null;
  return (
    <p className="mb-5 flex gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-[12px] text-amber-900">
      <Info width={14} height={14} className="mt-0.5 shrink-0" />
      {r.demo ? "Preview demo: this request and its centre responses are sample data." : "Preview: centre responses on this request are simulated. Nothing was sent to or received from a real institution."}
    </p>
  );
}

/** Renders children only when a referral has been unlocked with its access code in this session. */
export function RequireReferral({ children, allowWithdrawn = false }: { children: (r: Referral) => ReactNode; allowWithdrawn?: boolean }) {
  const { active } = useReferrals();
  if (!active) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16 text-center">
        <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-lilac-200 text-plum-800"><Lock width={18} height={18} /></span>
        <h1 className="mt-4 text-2xl font-bold">Enter your access code first</h1>
        <p className="mt-2 text-sm text-muted">For privacy, request details only open after you enter your private access code. Codes are never kept in the address bar or browser history.</p>
        <Link href="/track" className={`${btn.primary} mt-6`}>Go to Track My Request</Link>
      </div>
    );
  }
  if (active.withdrawnAt && !allowWithdrawn) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-12">
        <AccessStateCard state="denied" extra={<Link href="/track/withdrawn" className="mt-3 inline-block text-[12px] font-medium text-plum-800 hover:underline">View withdrawal status →</Link>} />
      </div>
    );
  }
  return <>{children(active)}</>;
}
