import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "../../AdminShell";
import { PartnerDetail } from "../../PartnerDetail";

export const metadata: Metadata = { title: "Partner Detail — Mela Admin" };

// Seeded ids are prerendered; applications submitted at runtime render on demand.
export function generateStaticParams() {
  return [{ id: "ORG-2026-041" }, { id: "ORG-2026-040" }, { id: "ORG-2026-039" }];
}

export default function PartnerDetailPage({ params }: PageProps<"/admin/partners/[id]">) {
  return (
    <AdminShell active="partners">
      <Suspense fallback={<p className="px-6 py-10 text-center text-sm text-muted">Loading application…</p>}>
        <PartnerDetail params={params} />
      </Suspense>
    </AdminShell>
  );
}
