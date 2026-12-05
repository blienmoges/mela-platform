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
import { cityCoordinates, LeafletSupportMap, type MapLocation } from "./LeafletSupportMap";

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
type DirectoryView = "list" | "map";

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
const googleMapsHref = (i: Institution) => {
  const place = i.city === "Multiple" ? i.coverage : i.city;
  const query = [i.name, place, "Ethiopia"].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

function Card({ inst }: { inst: Institution }) {
  const isPartner = inst.slug.startsWith("partner-");
  return (
    <article className="flex flex-col rounded-2xl border border-lilac-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-lilac-100 px-2.5 py-0.5 text-[11px] font-medium text-plum-800">
          <Tag width={11} height={11} /> {inst.category}
        </span>
        <span className="text-[11px] text-muted">{inst.listing}</span>
      </div>
      <h3 className="mt-3 text-[16px] font-semibold leading-snug">
        <a href={googleMapsHref(inst)} target="_blank" rel="noopener noreferrer" className="hover:text-plum-800 hover:underline">
          {inst.name}
        </a>
      </h3>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">{inst.summary}</p>
      <p className="mt-3 text-[11px] text-muted">Coverage: {inst.coverage}</p>
      <p className="text-[11px] text-muted">{inst.status}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <a href={googleMapsHref(inst)} target="_blank" rel="noopener noreferrer" className="rounded-md border border-lilac-200 px-4 py-2 text-[12px] font-medium hover:border-plum-600">
          Open in Google Maps
        </a>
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

function MapPanel({
  institutions,
  selectedSlug,
  onSelect,
}: {
  institutions: Institution[];
  selectedSlug: string | null;
  onSelect: (slug: string) => void;
}) {
  const selected = institutions.find((inst) => inst.slug === selectedSlug);
  const unmappedCount = institutions.filter((inst) => !cityCoordinates[inst.city]).length;
  const locations = useMemo(() => {
    const groups = new Map<string, MapLocation>();
    for (const inst of institutions) {
      const coordinates = cityCoordinates[inst.city];
      if (!coordinates) continue;
      const existing = groups.get(inst.city);
      if (existing) existing.institutions.push(inst);
      else groups.set(inst.city, { city: inst.city, coordinates, institutions: [inst] });
    }
    return Array.from(groups.values());
  }, [institutions]);

  return (
    <section className="overflow-hidden rounded-2xl border border-lilac-200 bg-white" aria-label="Map of listed support locations">
      <div className="flex items-center justify-between gap-3 border-b border-lilac-200 px-4 py-3">
        <div>
          <h2 className="text-[13px] font-semibold">Support locations in Ethiopia</h2>
          <p className="text-[11px] text-muted">
            {locations.length} mapped cities{unmappedCount > 0 ? ` · ${unmappedCount} broad listings shown in list only` : ""}
          </p>
        </div>
        <span className="rounded-full bg-lilac-100 px-2.5 py-1 text-[10px] font-medium text-plum-800">OpenStreetMap</span>
      </div>
      {locations.length === 0 && (
        <p className="px-4 pt-3 text-[12px] text-muted">No individual city positions are recorded for these listings. View them in the list instead.</p>
      )}
      <LeafletSupportMap locations={locations} selectedSlug={selectedSlug} onSelect={onSelect} />
      <p className="border-t border-lilac-200 px-4 py-2 text-[10px] leading-relaxed text-muted">
        Pins mark approximate city locations, not service addresses. OpenStreetMap receives standard map-tile requests. GPS is requested only if you choose Near me; your location is not saved.
      </p>
      {selected && (
        <div className="border-t border-lilac-200 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">{selected.city} · {selected.category}</p>
          <h3 className="mt-1 text-[14px] font-semibold">{selected.name}</h3>
          <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted">{selected.summary}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={googleMapsHref(selected)} target="_blank" rel="noopener noreferrer" className="rounded-md bg-plum-800 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-plum-900">
              Open in Google Maps
            </a>
            <Link href={detailHref(selected)} className="rounded-md bg-plum-800 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-plum-900">View Details</Link>
            <Link href={selected.slug.startsWith("partner-") ? `${detailHref(selected)}#contact` : `/support/${selected.slug}/request`} className="rounded-md border border-lilac-200 px-3 py-1.5 text-[11px] font-medium hover:border-plum-600">
              {selected.slug.startsWith("partner-") ? "Contact Directly" : "Request Assistance"}
            </Link>
          </div>
        </div>
      )}
    </section>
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
  const [view, setView] = useState<DirectoryView>("list");
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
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

  const findNearest = () => {
    if (!navigator.geolocation) {
      setLocationMessage("Your browser does not support location. Choose a region or city instead.");
      return;
    }

    setLocationMessage("Waiting for your location permission…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        let nearest: { institution: Institution; distance: number } | null = null;
        const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
        for (const institution of results) {
          const point = cityCoordinates[institution.city];
          if (!point) continue;
          const [latitude, longitude] = point;
          const dLat = toRadians(latitude - coords.latitude);
          const dLon = toRadians(longitude - coords.longitude);
          const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(toRadians(coords.latitude)) * Math.cos(toRadians(latitude)) * Math.sin(dLon / 2) ** 2;
          const distance = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          if (!nearest || distance < nearest.distance) nearest = { institution, distance };
        }

        if (!nearest) {
          setLocationMessage("No matching listings have a mapped city. Choose another filter or city.");
          return;
        }

        const nearestInstitution = nearest.institution;
        setSelectedSlug(nearestInstitution.slug);
        setView("map");
        const nearbyCount = results.filter((institution) => institution.city === nearestInstitution.city).length;
        setLocationMessage(
          `Showing ${nearbyCount} listed ${nearbyCount === 1 ? "organization" : "organizations"} in the closest mapped city: ${nearestInstitution.city}. Your location is not saved.`,
        );
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setSelectedSlug(null);
          setView("map");
          setLocationMessage(
            "Location access is blocked. Allow it in this site's browser settings, then select Near me again. All listed cities are shown on the map for now.",
          );
          return;
        }

        setLocationMessage("Could not read your location. Choose a region or city instead.");
      },
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 10_000 },
    );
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lilac-200 bg-white p-3">
          <p className="text-[13px] font-semibold">{results.length} Ethiopian support institutions</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={findNearest} className="rounded-md border border-lilac-200 px-2.5 py-2 text-[11px] font-medium text-muted hover:bg-lilac-100">
              Near me
            </button>
            <div role="group" aria-label="Directory display mode" className="flex rounded-lg border border-lilac-200 p-0.5">
              {(["list", "map"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={view === mode}
                  onClick={() => setView(mode)}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium capitalize ${view === mode ? "bg-plum-800 text-white" : "text-muted hover:bg-lilac-100"}`}
                >
                  {mode === "list" ? "List view" : "Map view"}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-[12px] text-muted">
              Sort by:
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-md border border-lilac-200 bg-white px-2 py-1.5 text-[12px] text-ink">
                <option value="relevance">Documented relevance</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </label>
          </div>
        </div>
        {locationMessage && <p role="status" className="mt-2 text-[11px] text-muted">{locationMessage}</p>}

        <div className="mt-4 grid grid-cols-1 items-start gap-4">
          {view === "list" && (
            <div className="space-y-3">
              {results.length ? (
                results.map((inst) => (
                  <div key={inst.slug}>
                    <Card inst={inst} />
                    {cityCoordinates[inst.city] && (
                      <button type="button" onClick={() => { setSelectedSlug(inst.slug); setView("map"); }} className="mt-1 px-2 text-[10px] font-medium text-plum-800 hover:underline">
                        Show on map
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-lilac-300 bg-white p-8 text-center text-sm text-muted">
                  {accessible
                    ? "No listings have documented accessibility details yet."
                    : "No institutions match these filters."}{" "}
                  <button onClick={clear} className="font-medium text-plum-800 underline">Clear filters</button>
                </div>
              )}
            </div>
          )}
          {view === "map" && (
            <div>
              {results.length ? (
                <MapPanel institutions={results} selectedSlug={selectedSlug} onSelect={setSelectedSlug} />
              ) : (
                <div className="flex min-h-64 items-center justify-center rounded-2xl border border-dashed border-lilac-300 bg-white p-8 text-center text-sm text-muted">
                  No mapped listings match these filters.{" "}
                  <button onClick={clear} className="ml-1 font-medium text-plum-800 underline">Clear filters</button>
                </div>
              )}
            </div>
          )}
        </div>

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
