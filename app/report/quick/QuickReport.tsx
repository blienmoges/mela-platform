"use client";

import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { assistancePresets, incidentTypes, regions, timeframes } from "@/lib/report";
import { AttachButtons } from "../AttachButtons";
import { useReport } from "../ReportContext";
import { btn, card, Select } from "../ui";
import { describeAttachments } from "../summary";

const MULTI_TYPES = "Multiple selected (from Guided Report)";
const CUSTOM_SUPPORT = "Custom selection (from Guided Report)";
const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

export function QuickReport() {
  const { draft, update, attachments, setGuidedStep } = useReport();

  const categoryOptions = ["Prefer not to specify", ...incidentTypes.filter((t) => t.id !== "unspecified").map((t) => t.title)];
  const categoryValue =
    draft.types.length > 1 ? MULTI_TYPES
      : draft.types.length === 1 && draft.types[0] !== "unspecified" ? incidentTypes.find((t) => t.id === draft.types[0])!.title
        : "Prefer not to specify";

  const preset = assistancePresets.find((p) => sameSet(p.supports, draft.supports));
  const assistanceValue = preset?.label ?? CUSTOM_SUPPORT;

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-6 px-6 py-10 lg:grid-cols-[1.7fr_1fr]">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Quick Report</h1>
        <p className="mt-2 max-w-2xl text-[14px] text-muted">
          Share what happened in the format that feels most comfortable. You can write, record or upload voice, or attach photos and videos together — all fields are optional.
        </p>

        <section className={`${card} mt-6`}>
          <label className="block">
            <span className="text-[12px] font-semibold">Describe what happened (optional)</span>
            <textarea value={draft.story} onChange={(e) => update({ story: e.target.value })} rows={6} placeholder="Write in your own words, in English or Amharic. Share only what you feel comfortable sharing." className="mt-2 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none" />
          </label>
          <div className="mt-4 border-t border-lilac-200 pt-4">
            <p className="mb-3 text-[12px] font-semibold">Add voice, photos, or video (optional)</p>
            <AttachButtons from="/report/quick" />
            {attachments.length > 0 && (
              <Link href="/report/quick/attachments" className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-plum-800 hover:underline">
                {describeAttachments(attachments)} added • Review attachments <ArrowRight width={12} height={12} />
              </Link>
            )}
            <p className="mt-3 text-[12px] text-muted">
              Mela never accesses your microphone or uploads files automatically. Note: attachments may contain metadata, voices, or images that could reveal identities or locations.
            </p>
          </div>
        </section>

        <section className={`${card} mt-5 grid gap-4 sm:grid-cols-2`}>
          <Select
            label="Incident category (optional)"
            value={categoryValue}
            options={draft.types.length > 1 ? [MULTI_TYPES, ...categoryOptions] : categoryOptions}
            onChange={(v) => {
              if (v === MULTI_TYPES) return;
              const t = incidentTypes.find((x) => x.title === v);
              update({ types: t ? [t.id] : [] });
            }}
          />
          <Select label="Broad region (optional)" value={draft.region} onChange={(region) => update({ region })} options={regions} />
          <Select label="Incident timeframe (optional)" value={draft.timeframe} onChange={(timeframe) => update({ timeframe })} options={timeframes} />
          <Select
            label="Requested assistance"
            value={assistanceValue}
            options={preset ? assistancePresets.map((p) => p.label) : [CUSTOM_SUPPORT, ...assistancePresets.map((p) => p.label)]}
            onChange={(v) => {
              const p = assistancePresets.find((x) => x.label === v);
              if (p) update({ supports: p.supports });
            }}
          />
        </section>

        <div className="mt-6 flex justify-between gap-3">
          <Link href="/report" className={btn.secondary}>Back</Link>
          <Link href="/report/quick/institution" className={btn.primary}>Choose Receiving Institution <ArrowRight width={14} height={14} /></Link>
        </div>
      </div>

      <aside className="space-y-4 lg:mt-24">
        <section className={card}>
          <h2 className="font-semibold">What happens next</h2>
          <ol className="mt-2 list-decimal space-y-0.5 pl-4 text-[12px] text-muted">
            <li>You select the receiving institution.</li>
            <li>You review every detail and attachment.</li>
            <li>Nothing is shared until you give Informed Consent.</li>
          </ol>
        </section>
        <section className="rounded-2xl border border-lilac-300 bg-lilac-200 p-6">
          <h2 className="font-semibold text-plum-950">Privacy &amp; Information Sharing</h2>
          <p className="mt-2 text-[12px] text-plum-900/80">
            In the live platform, reports and attachments use encrypted storage with restricted institutional access. In this preview, submissions are not transmitted to external organizations.
          </p>
        </section>
        <section className={card}>
          <h2 className="font-semibold">Other Options</h2>
          <ul className="mt-3 space-y-2 text-[12px] font-medium">
            <li><Link href="/report/guided" onClick={() => setGuidedStep(0)} className="text-plum-800 hover:underline">Switch to Guided Reporting (keeps entries) →</Link></li>
            <li><Link href="/safety" className="text-red-700 hover:underline">Urgent Safety Information →</Link></li>
            <li><Link href="/ai-navigator" className="text-plum-800 hover:underline">Ask Mela AI Navigator →</Link></li>
            <li><Link href="/support" className="text-plum-800 hover:underline">Request Support Without Reporting →</Link></li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
