import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { PartnerPublic } from "./PartnerPublic";

export const metadata: Metadata = { title: "Partner Organization — Mela" };

// Partners are approved at runtime; seeded application ids are prerendered as examples.
export function generateStaticParams() {
  return [{ id: "ORG-2026-041" }, { id: "ORG-2026-040" }, { id: "ORG-2026-039" }];
}

export default function PartnerPage({ params }: PageProps<"/support/partner/[id]">) {
  return (
    <>
      <SiteHeader active="support" />
      <main className="flex-1 bg-lilac-50">
        <Suspense fallback={<p className="px-6 py-10 text-center text-sm text-muted">Loading…</p>}>
          <PartnerPublic params={params} />
        </Suspense>
      </main>
      <SimpleFooter />
    </>
  );
}
