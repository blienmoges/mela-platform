import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { reportFooterLinks } from "@/lib/footers";
import { QuickInstitution } from "../QuickSteps";

export const metadata: Metadata = { title: "Choose Institution — Mela" };

export default function Page() {
  return (
    <>
      <SiteHeader active="report" />
      <main className="flex-1 bg-lilac-50">
        <QuickInstitution />
      </main>
      <SimpleFooter tagline="Confidential Quick Reporting" links={reportFooterLinks} />
    </>
  );
}
