import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";

const links: [string, string][] = [
  ["Support Directory", "/support"],
  ["Urgent Safety", "/safety"],
  ["Privacy & Digital Safety", "/privacy"],
];

export function TrackShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader active="track" />
      <main className="flex-1 bg-lilac-50">{children}</main>
      <SimpleFooter links={links} />
    </>
  );
}
