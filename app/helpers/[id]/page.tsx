import type { Metadata } from "next";
import { Suspense } from "react";
import { HelperCase } from "./HelperCase";

export const metadata: Metadata = { title: "Referral — Mela Helper Portal", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <HelperCase />
    </Suspense>
  );
}
