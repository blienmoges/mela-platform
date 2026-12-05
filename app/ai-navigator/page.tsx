import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { Navigator } from "./Navigator";

export const metadata: Metadata = { title: "AI Navigator — Mela" };

export default function AiNavigatorPage() {
  return (
    <>
      <SiteHeader active="ai" />
      <main className="flex-1 bg-lilac-50">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <Navigator />
        </div>
      </main>
      <SimpleFooter />
    </>
  );
}
