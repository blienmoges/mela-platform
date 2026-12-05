import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { Verifier } from "./Verifier";

export const metadata: Metadata = { title: "Verify Evidence — Mela" };

export default function VerifyPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-lilac-50">
        <Suspense fallback={null}>
          <Verifier />
        </Suspense>
      </main>
      <SimpleFooter />
    </>
  );
}
