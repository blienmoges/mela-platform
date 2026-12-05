import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { reportFooterLinks } from "@/lib/footers";
import { QuickShare } from "../QuickSteps";

export const metadata: Metadata = { title: "Information Sharing Review — Mela" };

export default function Page() {
  return (
    <>
      <SiteHeader active="report" />
      <main className="flex-1 bg-lilac-50">
        <QuickShare />
      </main>
      <SimpleFooter tagline="Explicit Institution-Specific Consent" links={reportFooterLinks} />
    </>
  );
}
