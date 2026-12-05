import type { Metadata } from "next";
import { TrackShell } from "../TrackShell";
import { ScopeView } from "../views";

export const metadata: Metadata = { title: "Authorized Sharing Scope — Mela" };

export default function Page() {
  return (
    <TrackShell>
      <ScopeView />
    </TrackShell>
  );
}
