import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { reportFooterLinks } from "@/lib/footers";
import { VoiceRecorder } from "./VoiceRecorder";

export const metadata: Metadata = { title: "Voice Report — Mela" };

export default function VoicePage() {
  return (
    <>
      <SiteHeader active="report" />
      <main className="flex-1 bg-lilac-50">
        <VoiceRecorder />
      </main>
      <SimpleFooter tagline="Confidential Quick Reporting" links={reportFooterLinks} />
    </>
  );
}
