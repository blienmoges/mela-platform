import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { GuidedReport } from "../GuidedReport";

export const metadata: Metadata = { title: "Guided Report — Mela" };

export default function GuidedReportPage() {
  return (
    <>
      <SiteHeader active="report" />
      <GuidedReport />
    </>
  );
}
