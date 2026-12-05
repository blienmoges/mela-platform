import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { LanguagePicker } from "./LanguagePicker";

export const metadata: Metadata = { title: "Choose Language — Mela" };

export default function LanguagePage() {
  return (
    <>
      <SiteHeader active="language" />
      <main className="flex-1 bg-lilac-50">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <LanguagePicker />
        </div>
      </main>
      <SimpleFooter />
    </>
  );
}
