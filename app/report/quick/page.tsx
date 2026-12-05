import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { reportFooterLinks } from "@/lib/footers";
import { QuickReport } from "./QuickReport";

export const metadata: Metadata = { title: "Quick Report — Mela" };

export default function QuickReportPage() {
  return (
    <>
      <SiteHeader active="report" />
      <main className="flex-1 bg-lilac-50">
        <QuickReport />
      </main>
      <SimpleFooter tagline="Confidential Quick Reporting" links={reportFooterLinks} />
    </>
  );
}
