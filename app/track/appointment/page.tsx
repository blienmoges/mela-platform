import type { Metadata } from "next";
import { TrackShell } from "../TrackShell";
import { AppointmentView } from "../views";

export const metadata: Metadata = { title: "Appointment & Next Steps — Mela" };

export default function Page() {
  return (
    <TrackShell>
      <AppointmentView />
    </TrackShell>
  );
}
