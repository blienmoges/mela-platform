import type { Metadata } from "next";
import { TrackShell } from "./TrackShell";
import { TrackEntry } from "./TrackEntry";

export const metadata: Metadata = { title: "Track My Request — Mela" };

export default function TrackPage() {
  return (
    <TrackShell>
      <TrackEntry />
    </TrackShell>
  );
}
