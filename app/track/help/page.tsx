import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "@/components/icons";
import { btn } from "@/components/ui";
import { AccessStateCard, LostTokenCard, accessStates, type AccessState } from "../states";
import { TrackShell } from "../TrackShell";

export const metadata: Metadata = { title: "Referral Access States — Mela" };

export default function AccessStatesPage() {
  return (
    <TrackShell>
      <div className="mx-auto max-w-5xl px-6 py-10">
        <Link href="/track" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-plum-800 hover:underline">
          <ArrowLeft width={13} height={13} /> Back to Track My Referral
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Referral Access States &amp; Lost-Token Guidance</h1>
            <p className="mt-1 text-[13px] text-muted">Neutral, privacy-preserving responses that never reveal whether a specific record exists.</p>
          </div>
          <Link href="/support" className={btn.primary}>Browse Support Directory</Link>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {(Object.keys(accessStates) as AccessState[]).map((s) => <AccessStateCard key={s} state={s} live={false} />)}
        </div>
        <div className="mt-4"><LostTokenCard /></div>
      </div>
    </TrackShell>
  );
}
