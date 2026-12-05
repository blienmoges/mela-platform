"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  institutions,
  categoryLabel,
  ethiopianRegions,
  ethiopianRegionalCapitals,
  type Institution,
} from "@/lib/institutions";
import { ArrowRight, ChevronDown, Search, Tag } from "@/components/icons";
import { useAdmin } from "@/lib/admin";

const cats = ["All Categories", ...Array.from(new Set(Object.values(categoryLabel)))];
const baseLanguages = ["Amharic", "English", "Afaan Oromoo", "Tigrinya"];
const anyLanguage = "Any Language";
const allRegions = "All Regions";
const allCities = "All Cities";
const regionOptions = [allRegions, ...ethiopianRegions];
const matchesRegion = (inst: Institution, region: string) =>
  region === allRegions || (inst.regions ?? [inst.region]).includes(region);
const normalizeLanguage = (language: string) =>
  language.trim().toLowerCase().replace(/\s+/g, " ").replace("afaan oromo", "afaan oromoo");

type Sort = "relevance" | "name";

function Select({
  label, value, onChange, options,
}: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="block">
      <span className="text-[12px] font-semibold">{label}</span>
      <span className="relative mt-1.5 block">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-lg border border-lilac-200 bg-white px-3 py-2 pr-8 text-[13px] focus:border-plum-600 focus:outline-none"
        >
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
        <ChevronDown width={14} height={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
      </span>
    </label>
  );
}

const detailHref = (i: Institution) => (i.slug.startsWith("partner-") ? `/support/partner/${i.slug.slice(8)}` : `/support/${i.slug}`);

function Card({ inst }: { inst: Institution }) {
  const isPartner = inst.slug.startsWith("partner-");
  return (
    <article className="flex flex-col rounded-2xl border border-lilac-200 bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-lilac-100 px-2.5 py-0.5 text-[11px] font-medium text-plum-800">
          <Tag width={11} height={11} /> {inst.category}
        </span>
        <span className="text-[11px] text-muted">{inst.listing}</span>
      </div>
      <h3 className="mt-3 text-[16px] font-semibold leading-snug">{inst.name}</h3>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">{inst.summary}</p>
      <p className="mt-3 text-[11px] text-muted">Coverage: {inst.coverage}</p>
      <p className="text-[11px] text-muted">{inst.status}</p>
      <div className="mt-auto flex gap-2 pt-5">
        <Link href={detailHref(inst)} className="rounded-md bg-plum-800 px-4 py-2 text-[12px] font-medium text-white hover:bg-plum-900">
          View Details
        </Link>
        <Link href={isPartner ? `${detailHref(inst)}#contact` : `/support/${inst.slug}/request`} className="rounded-md border border-lilac-200 px-4 py-2 text-[12px] font-medium hover:border-plum-600">
          {isPartner ? "Contact Directly" : "Request Assistance"}
        </Link>
      </div>
    </article>
  );
}

export function Directory() {
  const { approvedPartners } = useAdmin();
  const all = useMemo(() => [...institutions, ...approvedPartners], [approvedPartners]);
  const languageOptions = useMemo(() => [
    anyLanguage,
    ...Array.from(new Set([...baseLanguages, ...all.flatMap((inst) => inst.languages ?? [])]))
      .sort((a, b) => a.localeCompare(b)),
  ], [all]);
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState(allRegions);
  const [city, setCity] = useState(allCities);
  const [category, setCategory] = useState(cats[0]);
  const [language, setLanguage] = useState(anyLanguage);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [accessible, setAccessible] = useState(false);
  const [sort, setSort] = useState<Sort>("relevance");
  const cities = useMemo(() => {
    const capitals = ethiopianRegionalCapitals
      .filter((entry) => region === allRegions || entry.region === region)
      .map((entry) => entry.city);
    const listedCities = all
      .filter((inst) => matchesRegion(inst, region) && inst.city !== "Multiple")
      .map((inst) => inst.city);
    return [
      allCities,
      ...Array.from(new Set([...capitals, ...listedCities])).sort((a, b) => a.localeCompare(b)),
    ];
  }, [all, region]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = all.filter((i) => {
      if (q && !`${i.name} ${i.summary} ${i.category} ${i.city} ${i.region} ${i.coverage} ${i.languages?.join(" ") ?? ""} ${i.services.join(" ")}`.toLowerCase().includes(q)) return false;
      if (!matchesRegion(i, region)) return false;
      if (city !== allCities && i.city !== city) return false;
      if (category !== "All Categories" && categoryLabel[i.category] !== category) return false;
      if (language !== anyLanguage && !i.languages?.some((supported) => normalizeLanguage(supported) === normalizeLanguage(language))) return false;
      if (remoteOnly && !i.remote) return false;
      if (accessible && i.accessible !== true) return false;
      return true;
    });
    return sort === "name" ? [...list].sort((a, b) => a.name.localeCompare(b.name)) : list;
  }, [all, query, region, city, category, language, remoteOnly, accessible, sort]);

  const clear = () => {
    setQuery(""); setRegion(allRegions); setCity(allCities); setCategory(cats[0]);
    setLanguage(anyLanguage); setRemoteOnly(false); setAccessible(false);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <aside className="self-start rounded-2xl border border-lilac-200 bg-white p-5 lg:sticky lg:top-24">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Filter Services</h2>
          <button onClick={clear} className="text-[12px] text-muted hover:text-plum-800">Clear All Filters</button>
        </div>
        <div className="mt-5 space-y-4">
          <label className="block">
            <span className="text-[12px] font-semibold">Search organization or service</span>
            <span className="relative mt-1.5 block">
              <Search width={14} height={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. EWLA, One-Stop, shelter"
                className="w-full rounded-lg border border-lilac-200 bg-lilac-50 py-2 pl-8 pr-3 text-[13px] focus:border-plum-600 focus:outline-none"
              />
            </span>
          </label>
          <Select label="Region" value={region} onChange={(value) => { setRegion(value); setCity(allCities); }} options={regionOptions} />
          <Select label="City" value={city} onChange={setCity} options={cities} />
          <p className="-mt-3 text-[10px] text-muted">
            Includes regional capitals; results appear only when a provider is listed for that city.
          </p>
          <Select label="Support category" value={category} onChange={setCategory} options={cats} />
          <Select label="Preferred language" value={language} onChange={setLanguage} options={languageOptions} />
          <fieldset>
            <legend className="text-[12px] font-semibold">Additional options</legend>
            <label className="mt-2 flex items-center gap-2 text-[12px] text-muted">
              <input type="checkbox" checked={remoteOnly} onChange={(e) => setRemoteOnly(e.target.checked)} className="accent-plum-800" />
              Remote support options
            </label>
            <label className="mt-1.5 flex items-center gap-2 text-[12px] text-muted">
              <input type="checkbox" checked={accessible} onChange={(e) => setAccessible(e.target.checked)} className="accent-plum-800" />
              Accessibility documented
            </label>
          </fieldset>
        </div>
      </aside>

      <section aria-live="polite">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[13px] font-semibold">{results.length} Ethiopian support institutions</p>
          <label className="flex items-center gap-2 text-[12px] text-muted">
            Sort by:
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-md border border-lilac-200 bg-white px-2 py-1 text-[12px] text-ink">
              <option value="relevance">Documented relevance</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </label>
        </div>

        {results.length ? (
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {results.map((i) => <Card key={i.slug} inst={i} />)}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-lilac-300 bg-white p-10 text-center text-sm text-muted">
            {accessible
              ? "No listings have documented accessibility details yet."
              : "No institutions match these filters."}{" "}
            <button onClick={clear} className="font-medium text-plum-800 underline">Clear filters</button>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-lilac-300 bg-lilac-200 p-6">
          <div>
            <p className="font-semibold text-plum-950">Are you a support organization?</p>
            <p className="mt-1 max-w-md text-[13px] text-plum-900/80">
              Apply to join Mela&apos;s verified directory so survivors can find and connect with your services.
            </p>
          </div>
          <Link href="/partners" className="inline-flex items-center gap-2 rounded-lg bg-plum-800 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-plum-900">
            Apply as a Partner <ArrowRight width={14} height={14} />
          </Link>
        </div>
      </section>
    </div>
  );
}
