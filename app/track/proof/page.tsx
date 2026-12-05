import type { Metadata } from "next";
import { TrackShell } from "../TrackShell";
import { ProofView } from "./ProofView";

export const metadata: Metadata = { title: "Court-Ready Proof — Mela" };

export default function Page() {
  return (
    <TrackShell>
      <ProofView />
    </TrackShell>
  );
}
