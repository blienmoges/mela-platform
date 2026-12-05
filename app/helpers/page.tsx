import type { Metadata } from "next";
import { HelperHome } from "./HelperHome";

export const metadata: Metadata = { title: "Helper Portal — Mela", robots: { index: false, follow: false } };

export default function Page() {
  return <HelperHome />;
}
