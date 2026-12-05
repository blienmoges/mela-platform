import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { reportFooterLinks } from "@/lib/footers";
import { QuickAttachments } from "../QuickSteps";

export const metadata: Metadata = { title: "Report Attachments — Mela" };

export default function Page() {
  return (
    <>
      <SiteHeader active="report" />
      <main className="flex-1 bg-lilac-50">
        <QuickAttachments />
      </main>
      <SimpleFooter tagline="Confidential Quick Reporting" links={reportFooterLinks} />
    </>
  );
}
