"use client";

import { useState } from "react";
import { blockedInstitutions, matchInstitutions } from "@/lib/report";
import { getInstitution } from "@/lib/institutions";
import { useReport } from "./ReportContext";
import { InstitutionCard } from "./ui";

export function InstitutionPicker() {
  const { draft, update } = useReport();
  const [showAll, setShowAll] = useState(false);
  const blocked = blockedInstitutions(draft.relationship, draft.avoid);
  const all = matchInstitutions(draft.supports);
  // Never offer an institution connected to the person who hurt her.
  const matches = all.matches.filter((i) => !blocked.has(i.slug));
  const others = all.others.filter((i) => !blocked.has(i.slug));
  // Keep a chosen institution visible even if it is outside the current matches.
  const list = showAll ? [...matches, ...others] : matches;
  const chosenHidden = !showAll && draft.institution && !matches.some((m) => m.slug === draft.institution);
  const shown = chosenHidden ? [...list, ...others.filter((o) => o.slug === draft.institution)] : list;

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2">
        {shown.map((inst) => (
          <InstitutionCard
            key={inst.slug}
            inst={inst}
            selected={draft.institution === inst.slug}
            onSelect={() => update({ institution: draft.institution === inst.slug ? null : inst.slug })}
          />
        ))}
      </div>
      {blocked.size > 0 && (
        <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[12px] text-emerald-900">
          Hidden for your safety: {[...blocked.keys()].map((s) => getInstitution(s)?.name ?? s).join(", ")}. Mela will never send your report there.
        </p>
      )}
      {others.length > 0 && (
        <button onClick={() => setShowAll((s) => !s)} className="mt-4 text-[12px] font-medium text-plum-800 hover:underline">
          {showAll ? "Show only institutions matching your requested support" : `Show all institutions (${others.length} more)`}
        </button>
      )}
    </div>
  );
}
