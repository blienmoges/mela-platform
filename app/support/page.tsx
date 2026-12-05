import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { Directory } from "./Directory";

export const metadata: Metadata = { title: "Support Directory — Mela" };

export default function SupportPage() {
  return (
    <>
      <SiteHeader active="support" />
      <main className="flex-1 bg-lilac-50">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Find the support you need.</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted">
                Public directory of documented Ethiopian support institutions. Filter by region and
                preferences, or choose Near me to temporarily use your location. It is not saved.
              </p>
            </div>
            <p className="text-[12px] text-muted">Verified directory • Secure referrals through Mela</p>
          </div>
          <div className="mt-8">
            <Directory />
          </div>
        </div>
      </main>
      <SimpleFooter />
    </>
  );
}
