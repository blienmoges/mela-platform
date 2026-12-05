import type { Metadata } from "next";
import { TrackShell } from "../TrackShell";
import { WithdrawView } from "../views";

export const metadata: Metadata = { title: "Withdraw Request — Mela" };

export default function Page() {
  return (
    <TrackShell>
      <WithdrawView />
    </TrackShell>
  );
}
