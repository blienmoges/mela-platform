"use client";

import { institutions } from "@/lib/institutions";
import { institutionalRelationships, perpetratorRelationships } from "@/lib/report";
import { useReport } from "./ReportContext";

/**
 * "Who hurt you?" (optional). If the person works at, or controls, an institution in the directory,
 * she can mark it and Mela will never send her report there. Police officers and officials
 * automatically exclude police units.
 */
export function WhoHurtYou() {
  const { draft, update } = useReport();
  const showPlaces = institutionalRelationships.has(draft.relationship);
  const toggle = (slug: string) => {
    const avoid = draft.avoid.includes(slug) ? draft.avoid.filter((s) => s !== slug) : [...draft.avoid, slug];
    update({ avoid, institution: avoid.includes(draft.institution ?? "") ? null : draft.institution });
  };

  return (
    <section className="rounded-2xl border border-lilac-200 bg-white p-6">
      <h2 className="text-[15px] font-semibold">Who hurt you? (optional)</h2>
      <p className="mt-1 text-[12px] text-muted">
        This only helps Mela keep your report away from the wrong people. You never need to give a name.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {perpetratorRelationships.map((r) => (
          <label key={r.id} className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13px] ${draft.relationship === r.id ? "border-plum-700 bg-lilac-100" : "border-lilac-200 hover:border-plum-600"}`}>
            <input type="radio" name="relationship" checked={draft.relationship === r.id} onChange={() => update({ relationship: r.id })} className="accent-plum-800" />
            {r.title}
          </label>
        ))}
      </div>
      {draft.relationship === "police_official" && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2.5 text-[12px] text-emerald-900">
          Mela will not send your report to any police unit. You can still get healthcare, legal aid and shelter.
        </p>
      )}
      {showPlaces && (
        <fieldset className="mt-5 border-t border-lilac-200 pt-4">
          <legend className="text-[13px] font-semibold">Does this person work at, or have influence over, any of these places?</legend>
          <p className="mt-1 text-[12px] text-muted">Mela will never send your report to a place you tick, even by mistake.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {institutions.map((i) => (
              <label key={i.slug} className="flex cursor-pointer items-start gap-2.5 text-[12px]">
                <input type="checkbox" checked={draft.avoid.includes(i.slug)} onChange={() => toggle(i.slug)} className="mt-0.5 accent-plum-800" />
                {i.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </section>
  );
}
