import type { Metadata } from "next";
import { TrackShell } from "../TrackShell";
import { WithdrawnView } from "../views";

export const metadata: Metadata = { title: "Request Withdrawn — Mela" };

export default function Page() {
  return (
    <TrackShell>
      <WithdrawnView />
    </TrackShell>
  );
}
