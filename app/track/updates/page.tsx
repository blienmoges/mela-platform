import type { Metadata } from "next";
import { TrackShell } from "../TrackShell";
import { UpdatesView } from "../views";

export const metadata: Metadata = { title: "Provider Follow-up — Mela" };

export default function Page() {
  return (
    <TrackShell>
      <UpdatesView />
    </TrackShell>
  );
}
