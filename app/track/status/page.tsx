import type { Metadata } from "next";
import { TrackShell } from "../TrackShell";
import { StatusOverview } from "./StatusOverview";

export const metadata: Metadata = { title: "Request Status — Mela" };

export default function Page() {
  return (
    <TrackShell>
      <StatusOverview />
    </TrackShell>
  );
}
