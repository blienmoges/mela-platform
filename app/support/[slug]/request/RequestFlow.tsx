"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle, ChevronDown, Shield } from "@/components/icons";
import type { Institution, SupportId } from "@/lib/institutions";
import { useReferrals, type Referral } from "@/lib/referrals";
import { regionToApi, supportsToApi } from "@/lib/api";

const services = [
  "Legal assistance",
  "Medical care",
  "Psychosocial counselling",
  "Shelter & protection",
  "Economic empowerment",
  "Remote assistance",
];
const regions = ["Addis Ababa", "Amhara", "Oromia", "Tigray", "Sidama", "SNNPR", "Somali", "Afar", "Other / prefer not to say"];
const languages = ["Amharic (አማርኛ)", "English", "Afaan Oromoo", "Tigrinya"];

const serviceFor: Record<string, string> = {
  "Legal Aid": "Legal assistance",
  Healthcare: "Medical care",
  "Shelter & Protection": "Shelter & protection",
  "Shelter & Rehab": "Shelter & protection",
  "Protection Services": "Shelter & protection",
};

const supportFor: Record<string, SupportId> = {
  "Legal assistance": "legal",
  "Medical care": "healthcare",
  "Psychosocial counselling": "psychosocial",
  "Shelter & protection": "shelter",
  "Economic empowerment": "economic",
  "Remote assistance": "unsure",
};

type Inst = Pick<Institution, "slug" | "name" | "category" | "coverage" | "status" | "region">;

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="block">
      <span className="text-[12px] font-semibold">{label}</span>
      <span className="relative mt-1.5 block">
        <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full appearance-none rounded-lg border border-lilac-200 bg-white px-3 py-2.5 pr-8 text-[13px] focus:border-plum-600 focus:outline-none">
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
        <ChevronDown width={14} height={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
      </span>
    </label>
  );
}

const card = "rounded-2xl border border-lilac-200 bg-white p-6";

export function RequestFlow({ inst }: { inst: Inst }) {
  const [step, setStep] = useState<"form" | "review" | "done">("form");
  const [service, setService] = useState(serviceFor[inst.category] ?? services[0]);
  const [region, setRegion] = useState(regions.includes(inst.region) ? inst.region : regions[0]);
  const [language, setLanguage] = useState(languages[0]);
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [created, setCreated] = useState<Referral | null>(null);
  const { create, open, lastCreated } = useReferrals();
  // The store replaces the placeholder with the real referral once the backend confirms it.
  const createdLive = created ? (lastCreated ?? created) : null;

  const langShort = language.replace(/ \(.*\)/, "");

  if (step === "done" && createdLive && (createdLive.pending || createdLive.error)) {
    return (
      <div className={`${card} mx-auto max-w-2xl text-center`}>
        <h1 className="mt-1 text-2xl font-bold">{createdLive.error ? "Your request was not sent" : "Sending your request securely…"}</h1>
        <p className="mt-2 text-sm text-muted">{createdLive.error ?? "Sealing your request for the institution you chose."}</p>
      </div>
    );
  }

  if (step === "done" && createdLive) {
    const created = createdLive;
    return (
      <div className={`${card} mx-auto max-w-2xl text-center`}>
        <CheckCircle width={36} height={36} className="mx-auto text-plum-700" />
        <p className="mt-3 text-[11px] text-muted">Request Reference: {created.ref}</p>
        <h1 className="mt-1 text-2xl font-bold">Assistance request recorded</h1>
        <p className="mt-2 text-sm text-muted">
          Sent securely to {inst.name}. Only they can open it. Use this private access code to check
          your request in Track Referral.
        </p>
        <p className="mx-auto mt-5 w-fit rounded-lg bg-lilac-100 px-5 py-3 font-mono text-lg tracking-widest text-plum-900">{created.token}</p>
        <p className="mt-2 text-[12px] text-muted">Store it only where others cannot see it. Mela never sends SMS or email.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/track/status" onClick={() => open(created.ref)} className="rounded-lg bg-plum-800 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-plum-900">Track My Request</Link>
          <Link href="/" className="rounded-lg border border-lilac-200 px-5 py-2.5 text-[13px] font-medium hover:border-plum-600">Return Home</Link>
        </div>
        <button
          onClick={() => { setCreated(null); setContact(""); setNote(""); setConsent(false); setStep("form"); }}
          className="mt-4 text-[12px] font-medium text-plum-800 hover:underline"
        >
          Make another request
        </button>
      </div>
    );
  }

  if (step === "review") {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight">Review your assistance request</h1>
        <p className="mt-1 text-[13px] text-muted">Only the minimum necessary information is shared. No incident details are included.</p>

        <section className={`${card} mt-6`}>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-[11px] text-muted">Requested Service</p>
              <p className="mt-0.5 font-semibold">{service} ({langShort})</p>
            </div>
            <div>
              <p className="text-[11px] text-muted">Receiving Institution</p>
              <p className="mt-0.5 font-semibold">{inst.name}</p>
            </div>
          </div>

          <h2 className="mt-7 text-[14px] font-semibold">Information proposed for sharing</h2>
          <p className="mt-1 text-[12px] text-muted">
            Requested support category ({service}), broad region ({region}), and preferred language ({langShort}).
            No incident report or narrative is shared.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-lilac-200 bg-lilac-50 p-3">
              <p className="text-[11px] text-muted">Optional safe contact</p>
              <p className="mt-0.5 text-[13px]">{contact.trim() || "Not provided — nothing shared"}</p>
            </div>
            <div className="rounded-lg border border-lilac-200 bg-lilac-50 p-3">
              <p className="text-[11px] text-muted">Optional note</p>
              <p className="mt-0.5 text-[13px]">{note.trim() || "Not provided — nothing shared"}</p>
            </div>
          </div>
          <label className="mt-4 flex items-start gap-3 rounded-lg border border-lilac-200 bg-lilac-50 p-4 text-[13px]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-plum-800" />
            I agree to share this limited support request with {inst.name}.
          </label>
        </section>

        <div className="mt-6 flex justify-between">
          <button onClick={() => setStep("form")} className="inline-flex items-center gap-1.5 rounded-lg border border-lilac-200 bg-white px-4 py-2 text-[13px] font-medium hover:border-plum-600">
            <ArrowLeft width={14} height={14} /> Back
          </button>
          <button
            disabled={!consent}
            onClick={() => {
              setCreated(
                create({
                  kind: "assistance",
                  institution: inst.slug,
                  supports: [supportFor[service]],
                  scope: {
                    incident: [],
                    context: `${region} • Preferred language: ${langShort}`,
                    story: note.trim(),
                    files: [],
                    excluded: 0,
                    purpose: `${service} (${langShort}) — no incident details`,
                  },
                  contact: { method: contact.trim() ? "Safe contact provided" : "Messages in Track My Request", phone: contact.trim(), time: "Anytime" },
                  submission: {
                    type: "assistance",
                    body: {
                      category: supportsToApi([supportFor[service]])[0],
                      institution_id: inst.slug,
                      region: regionToApi(region),
                      preferred_language: langShort.startsWith("Amharic") ? "am" : langShort.startsWith("Afaan") ? "om" : langShort.startsWith("Tigr") ? "ti" : langShort.startsWith("Soma") ? "so" : "en",
                      safe_contact: contact.trim() || null,
                      note: note.trim() || null,
                    },
                  },
                }),
              );
              setStep("done");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-plum-800 px-5 py-2 text-[13px] font-medium text-white hover:bg-plum-900 disabled:cursor-not-allowed disabled:bg-lilac-200 disabled:text-plum-800/60"
          >
            Submit Referral <ArrowRight width={14} height={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <span className="rounded-full bg-lilac-200 px-2.5 py-0.5 text-[11px] font-medium text-plum-800">No incident report required</span>
      <h1 className="mt-3 text-2xl font-bold tracking-tight">Request assistance directly</h1>
      <p className="mt-1 text-[13px] text-muted">
        Choose the type of support you need and select a demonstration provider. You do not need to classify or describe any incident.
      </p>

      <section className={`${card} mt-6 grid gap-4 sm:grid-cols-3`}>
        <Select label="Support category" value={service} onChange={setService} options={services} />
        <Select label="Region (optional)" value={region} onChange={setRegion} options={regions} />
        <Select label="Preferred language" value={language} onChange={setLanguage} options={languages} />
      </section>

      <section className={`${card} mt-5`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold">Optional safe contact or note</h2>
            <p className="text-[12px] text-muted">Leave both blank if you prefer not to share any contact info or details.</p>
          </div>
          <span className="rounded-full border border-lilac-200 px-2.5 py-0.5 text-[11px] text-muted">Optional</span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-[12px] font-semibold">Safe way to reach you (optional)</span>
            <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="e.g. phone number, safe hours, or leave blank" className="mt-1.5 w-full rounded-lg border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none" />
          </label>
          <label className="block">
            <span className="text-[12px] font-semibold">Anything you want them to know (optional)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. prefer female legal counsel, or leave blank" className="mt-1.5 w-full rounded-lg border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none" />
          </label>
        </div>
      </section>

      <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-plum-700 bg-white p-5">
        <div>
          <div className="flex gap-2">
            <span className="rounded-full bg-lilac-200 px-2 py-0.5 text-[10px] font-medium text-plum-800">{inst.category}</span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">Preview Directory</span>
          </div>
          <p className="mt-2 font-semibold">{inst.name}</p>
          <p className="text-[12px] text-muted">{inst.coverage} • {inst.status.split(" • ")[0]}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-plum-800 px-3 py-1.5 text-[12px] font-medium text-white">
          <Shield width={13} height={13} /> Selected
        </span>
      </section>
      <p className="mt-2 text-[12px] text-muted">
        Want a different provider? <Link href="/support" className="font-medium text-plum-800 underline">Browse the directory</Link>
      </p>

      <div className="mt-6 flex justify-between">
        <Link href={`/support/${inst.slug}`} className="inline-flex items-center gap-1.5 rounded-lg border border-lilac-200 bg-white px-4 py-2 text-[13px] font-medium hover:border-plum-600">
          <ArrowLeft width={14} height={14} /> Back
        </Link>
        <button onClick={() => { setConsent(false); setStep("review"); }} className="inline-flex items-center gap-1.5 rounded-lg bg-plum-800 px-5 py-2 text-[13px] font-medium text-white hover:bg-plum-900">
          Continue to Review <ArrowRight width={14} height={14} />
        </button>
      </div>
    </div>
  );
}
