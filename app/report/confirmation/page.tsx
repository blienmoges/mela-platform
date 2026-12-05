import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { reportFooterLinks } from "@/lib/footers";
import { Confirmation } from "./Confirmation";

export const metadata: Metadata = { title: "Referral Confirmation — Mela" };

export default function Page() {
  return (
    <>
      <SiteHeader active="report" />
      <main className="flex-1 bg-lilac-50">
        <Confirmation />
      </main>
      <SimpleFooter tagline="Confidential Reporting" links={reportFooterLinks} />
    </>
  );
}
