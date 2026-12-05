import type { Metadata } from "next";
import { TrackShell } from "../TrackShell";
import { InfoRequestView } from "../views";

export const metadata: Metadata = { title: "Additional Information Request — Mela" };

export default function Page() {
  return (
    <TrackShell>
      <InfoRequestView />
    </TrackShell>
  );
}
