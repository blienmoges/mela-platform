"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Check, CheckCircle, ChevronDown, EyeOff, Info, Mic, Video } from "@/components/icons";
import type { Institution } from "@/lib/institutions";
import { formatDuration, formatSize, guidedSteps } from "@/lib/report";
import type { Attachment } from "./ReportContext";

export { btn, card } from "@/components/ui";

export function Select({ label, value, onChange, options, hint }: { label: string; value: string; onChange: (v: string) => void; options: string[]; hint?: string }) {
  return (
    <label className="block">
      <span className="text-[12px] font-semibold">{label}</span>
      <span className="relative mt-1.5 block">
        <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full appearance-none rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 pr-8 text-[13px] focus:border-plum-600 focus:outline-none">
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
        <ChevronDown width={14} height={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
      </span>
      {hint && <span className="mt-1.5 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export function Stepper({ current }: { current: number }) {
  return (
    <ol className="grid grid-cols-8 rounded-2xl border border-lilac-200 bg-white px-2 py-3">
      {guidedSteps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s} aria-current={active ? "step" : undefined} className="flex flex-col items-center gap-1 text-center">
            <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-semibold ${done ? "bg-emerald-700 text-white" : active ? "bg-plum-800 text-white" : "bg-lilac-200 text-plum-800"}`}>
              {done ? <Check width={12} height={12} /> : i + 1}
            </span>
            <span className={`text-[10px] sm:text-[11px] ${active ? "font-medium text-plum-900" : "text-muted"}`}>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function Notice({ icon = <Info width={14} height={14} />, tone = "lilac", children }: { icon?: ReactNode; tone?: "lilac" | "amber"; children: ReactNode }) {
  const cls = tone === "amber" ? "border border-amber-300 bg-amber-50 text-amber-900" : "bg-lilac-200 text-plum-900";
  return (
    <p className={`flex gap-2 rounded-lg px-4 py-3 text-[12px] ${cls}`}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </p>
  );
}

export function PageTitle({ title, text }: { title: string; text?: ReactNode }) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {text && <p className="mt-1 text-[13px] text-muted">{text}</p>}
    </div>
  );
}

export function InstitutionCard({ inst, selected, onSelect }: { inst: Institution; selected: boolean; onSelect: () => void }) {
  return (
    <article className={`flex flex-col rounded-2xl border bg-white p-5 ${selected ? "border-plum-700 ring-1 ring-plum-700" : "border-lilac-200"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-lilac-200 px-2.5 py-0.5 text-[11px] font-medium text-plum-800">{inst.category}</span>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] text-amber-800">Preview Directory</span>
      </div>
      <h3 className="mt-3 font-semibold leading-snug">{inst.name}</h3>
      <p className="mt-2 text-[12px] leading-relaxed text-muted">{inst.summary}</p>
      <p className="mt-3 border-b border-lilac-200 pb-3 text-[11px] text-muted">
        {inst.region} • {inst.status.split(" • ")[0]}
      </p>
      <div className="mt-auto flex gap-2 pt-4">
        <button onClick={onSelect} aria-pressed={selected} className={selected ? "inline-flex items-center gap-1.5 rounded-md bg-plum-800 px-4 py-2 text-[12px] font-medium text-white" : "rounded-md border border-plum-600 bg-lilac-200 px-4 py-2 text-[12px] font-medium text-plum-900 hover:bg-lilac-300"}>
          {selected ? <><CheckCircle width={13} height={13} /> Selected</> : "Select Institution"}
        </button>
        <Link href={`/support/${inst.slug}`} target="_blank" className="rounded-md border border-lilac-200 px-4 py-2 text-[12px] font-medium hover:border-plum-600">
          View Details
        </Link>
      </div>
    </article>
  );
}

export function AttachmentRow({ a, actions }: { a: Attachment; actions?: ReactNode }) {
  const [show, setShow] = useState(false);
  const Icon = a.kind === "Audio" ? Mic : a.kind === "Video" ? Video : EyeOff;
  const ext = a.name.split(".").pop()?.toUpperCase();
  const meta = [
    a.kind === "Photo" ? `Image (${ext})` : a.kind === "Video" ? `Video (${ext})` : "Audio",
    a.duration !== undefined ? formatDuration(a.duration) : null,
    formatSize(a.size),
    a.kind === "Audio" ? (show ? "Playing controls shown" : "Ready") : show ? "Preview shown" : "Thumbnail hidden for privacy",
  ].filter(Boolean).join(" • ");

  return (
    <div className="rounded-xl border border-lilac-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-lilac-200 text-plum-800"><Icon width={16} height={16} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{a.name}</span>
          <span className="block text-[11px] text-muted">{meta}</span>
        </span>
        <button onClick={() => setShow((s) => !s)} className="rounded border border-lilac-200 px-3 py-1 text-[11px] font-medium hover:border-plum-600">
          {a.kind === "Audio" ? (show ? "Hide" : "Play") : show ? "Hide Preview" : "Show Preview"}
        </button>
        {actions}
      </div>
      {show && (
        <div className="mt-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
          {a.kind === "Photo" && <img src={a.url} alt={a.name} className="max-h-64 rounded-md" />}
          {a.kind === "Audio" && <audio src={a.url} controls autoPlay className="w-full" />}
          {a.kind === "Video" && <video src={a.url} controls className="max-h-64 rounded-md" />}
        </div>
      )}
    </div>
  );
}
