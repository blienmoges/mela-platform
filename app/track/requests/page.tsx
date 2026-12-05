import type { Metadata } from "next";
import { TrackShell } from "../TrackShell";
import { RequestsList } from "../views";

export const metadata: Metadata = { title: "Your Requests — Mela" };

export default function Page() {
  return (
    <TrackShell>
      <RequestsList />
    </TrackShell>
  );
}
