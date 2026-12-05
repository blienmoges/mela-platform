"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle, ChevronDown, Send } from "@/components/icons";
import { btn } from "@/components/ui";
import { partnerCategories, useAdmin, type Application, type NewApplication, type PartnerCategory } from "@/lib/admin";
import { ethiopianRegions } from "@/lib/institutions";

const empty: NewApplication = { name: "", category: partnerCategories[0], city: "", region: ethiopianRegions[0], phone: "", email: "", license: "", languages: "", services: "" };

export function PartnerApplication() {
  const { apply } = useAdmin();
  const [form, setForm] = useState<NewApplication>(empty);
  const [submitted, setSubmitted] = useState<Application | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof NewApplication) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const field = "mt-1.5 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none";
  const label = "block text-[12px] font-semibold";

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <section className="rounded-2xl border border-lilac-200 bg-white p-8 text-center">
          <CheckCircle width={36} height={36} className="mx-auto text-emerald-700" />
          <h1 className="mt-4 text-2xl font-bold">Application submitted</h1>
          <p className="mt-2 text-sm text-muted">
            Thank you. <strong className="text-ink">{submitted.name}</strong> will be reviewed by the Mela team before it appears in the Support Directory.
          </p>
          <p className="mx-auto mt-5 w-fit rounded-lg bg-lilac-100 px-4 py-2 font-mono text-sm text-plum-900">Application ID: {submitted.id}</p>
          <p className="mt-3 text-[12px] text-muted">Keep this ID for your records. A Mela admin verifies your registration before your organization is listed.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/support" className={btn.primary}>Back to Support Directory</Link>
            <button onClick={() => { setForm(empty); setSubmitted(null); }} className={btn.secondary}>Submit Another</button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/support" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-plum-800 hover:underline">
        <ArrowLeft width={13} height={13} /> Back to Support Directory
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Apply as a Supporting Organization</h1>
      <p className="mt-1 text-[13px] text-muted">Submit your organization&apos;s details to be reviewed by the Mela team and listed in the verified Support Directory.</p>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const trimmed = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])) as NewApplication;
          setSending(true);
          setError(null);
          try {
            setSubmitted(await apply(trimmed));
          } catch (err) {
            setError(err instanceof Error ? err.message : "The application could not be sent. Please try again.");
          } finally {
            setSending(false);
          }
        }}
        className="mt-6 rounded-2xl border border-lilac-200 bg-white p-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>Organization Name<input required value={form.name} onChange={set("name")} placeholder="e.g., Selam Women's Legal Aid" className={field} /></label>
          <label className={label}>
            Primary Support Category
            <span className="relative block">
              <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as PartnerCategory }))} className={`${field} appearance-none pr-8`}>
                {partnerCategories.map((c) => <option key={c}>{c}</option>)}
              </select>
              <ChevronDown width={14} height={14} className="pointer-events-none absolute right-2.5 top-1/2 mt-[3px] -translate-y-1/2 text-muted" />
            </span>
          </label>
          <label className={label}>City<input required value={form.city} onChange={set("city")} placeholder="e.g., Hawassa" className={field} /></label>
          <label className={label}>
            Region
            <span className="relative block">
              <select value={form.region} onChange={set("region")} className={`${field} appearance-none pr-8`}>
                {ethiopianRegions.map((region) => <option key={region}>{region}</option>)}
              </select>
              <ChevronDown width={14} height={14} className="pointer-events-none absolute right-2.5 top-1/2 mt-[3px] -translate-y-1/2 text-muted" />
            </span>
          </label>
          <label className={label}>Registration / CSO License No.<input required value={form.license} onChange={set("license")} placeholder="e.g., CSO-ET-48219" className={field} /></label>
          <label className={label}>Contact Phone<input required type="tel" value={form.phone} onChange={set("phone")} placeholder="+251 11 000 0000" className={field} /></label>
          <label className={label}>Official Email<input required type="email" value={form.email} onChange={set("email")} placeholder="contact@organization.org" className={field} /></label>
        </div>
        <label className={`${label} mt-5`}>Languages Supported<input value={form.languages} onChange={set("languages")} placeholder="e.g., Amharic, English, Afaan Oromo" className={field} /></label>
        <label className={`${label} mt-5`}>Services Description<textarea required value={form.services} onChange={set("services")} rows={4} placeholder="Briefly describe the support services you provide and operating hours..." className={field} /></label>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-lilac-200 pt-5">
          <p className="text-[12px] text-muted">{error ? <span role="alert" className="text-red-700">{error}</span> : "Applications are reviewed by Mela admins before listing."}</p>
          <button type="submit" disabled={sending} className={`${btn.primary} disabled:opacity-60`}>{sending ? "Submitting…" : "Submit Application"} <Send width={14} height={14} /></button>
        </div>
      </form>
    </div>
  );
}
