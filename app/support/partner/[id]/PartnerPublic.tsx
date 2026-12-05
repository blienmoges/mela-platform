"use client";

import Link from "next/link";
import { use } from "react";
import { ArrowLeft, CheckCircle } from "@/components/icons";
import { useAdmin } from "@/lib/admin";

export function PartnerPublic({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { approvedPartners } = useAdmin();
  const inst = approvedPartners.find((p) => p.slug === `partner-${id}`);

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <Link href="/support" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-plum-800">
        <ArrowLeft width={13} height={13} /> Back to Support Directory
      </Link>
      {!inst ? (
        <section className="mt-5 rounded-2xl border border-lilac-200 bg-white p-10 text-center">
          <h1 className="text-xl font-bold">This organization is not listed</h1>
          <p className="mt-2 text-sm text-muted">It may still be under review, or its listing may have been withdrawn.</p>
        </section>
      ) : (
        <>
          <section className="mt-5 rounded-2xl border border-lilac-200 bg-white p-7">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-lilac-200 px-2.5 py-0.5 text-[11px] font-medium text-plum-800">{inst.category}</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] text-emerald-700">Verified partner • Approved by Mela admin</span>
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight md:text-3xl">{inst.name}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{inst.description}</p>
          </section>
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
            <section className="rounded-2xl border border-lilac-200 bg-white p-7">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Organization type &amp; role</p>
              <h2 className="mt-1 text-lg font-semibold">{inst.orgType}</h2>
              <p className="mt-2 text-[13px] text-muted">{inst.orgTypeDetail}</p>
              <h2 className="mt-7 text-lg font-semibold">Documented Services Offered</h2>
              <ul className="mt-3 space-y-2.5">
                {inst.services.map((s) => (
                  <li key={s} className="flex gap-2.5 text-[13px]"><CheckCircle width={16} height={16} className="mt-0.5 shrink-0 text-plum-700" /> {s}</li>
                ))}
              </ul>
              <h2 className="mt-7 text-lg font-semibold">Referral Process</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{inst.referral}</p>
            </section>
            <aside id="contact" className="scroll-mt-24 self-start rounded-2xl border border-lilac-200 bg-white p-6">
              <h2 className="font-semibold">Contact, Access &amp; Verification</h2>
              <dl className="mt-4 divide-y divide-lilac-100">
                {inst.contact.map((c) => (
                  <div key={c.label} className="flex justify-between gap-4 py-2.5 text-[12px]">
                    <dt className="text-muted">{c.label}</dt>
                    <dd className="text-right font-medium">{c.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
