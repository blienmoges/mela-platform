"use client";

import { useState } from "react";
import { matchInstitutions } from "@/lib/report";
import { useReport } from "./ReportContext";
import { InstitutionCard } from "./ui";

export function InstitutionPicker() {
  const { draft, update } = useReport();
  const [showAll, setShowAll] = useState(false);
  const { matches, others } = matchInstitutions(draft.supports);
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
      {others.length > 0 && (
        <button onClick={() => setShowAll((s) => !s)} className="mt-4 text-[12px] font-medium text-plum-800 hover:underline">
          {showAll ? "Show only institutions matching your requested support" : `Show all institutions (${others.length} more)`}
        </button>
      )}
    </div>
  );
}
