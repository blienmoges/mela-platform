import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { PartnerApplication } from "./PartnerApplication";

export const metadata: Metadata = { title: "Apply as a Supporting Organization — Mela" };

export default function PartnersPage() {
  return (
    <>
      <SiteHeader active="support" />
      <main className="flex-1 bg-lilac-50">
        <PartnerApplication />
      </main>
      <SimpleFooter links={[["Urgent Safety", "/safety"], ["Admin Console", "/admin"]]} />
    </>
  );
}
