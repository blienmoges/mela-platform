import Link from "next/link";
import type { ReactNode } from "react";
import { Alert, Ban, Clock, CloudOff, Help, Hourglass, Info, Lock } from "@/components/icons";
import { btn } from "@/components/ui";

export type AccessState = "loading" | "invalid" | "expired" | "unavailable" | "rate-limit" | "denied";

export const accessStates: Record<AccessState, { label: string; title: string; text: string; icon: typeof Info; tone: "plum" | "red" | "amber" }> = {
  loading: { label: "Loading", title: "Checking referral access", text: "Verifying your access token securely without storing it in your browser history.", icon: Hourglass, tone: "plum" },
  invalid: { label: "Invalid access token", title: "Unable to verify this token", text: "Check the characters you entered and try again. For privacy, Mela does not confirm whether a record exists.", icon: Alert, tone: "red" },
  expired: { label: "Expired access token", title: "Access window has ended", text: "This token is no longer active. You can submit a new assistance request or contact institutions directly.", icon: Clock, tone: "amber" },
  unavailable: { label: "Service unavailable", title: "Tracking is temporarily unavailable", text: "Please try again shortly, or use the public Support Directory to reach institutions directly by phone.", icon: CloudOff, tone: "amber" },
  "rate-limit": { label: "Rate limit reached", title: "Too many access attempts", text: "Access is temporarily paused to protect privacy. Please wait a few minutes before trying again.", icon: Lock, tone: "red" },
  denied: { label: "Access denied", title: "This request cannot be opened", text: "Access is restricted or the referral has been closed. Visit the Support Directory if you still need assistance.", icon: Ban, tone: "red" },
};

const toneCls = {
  plum: { icon: "bg-lilac-200 text-plum-800", label: "text-plum-800" },
  red: { icon: "bg-red-50 text-red-700", label: "text-red-700" },
  amber: { icon: "bg-amber-50 text-amber-700", label: "text-amber-700" },
};

export function AccessStateCard({ state, extra, live = true }: { state: AccessState; extra?: ReactNode; live?: boolean }) {
  const s = accessStates[state];
  const t = toneCls[s.tone];
  return (
    <div role={live ? (state === "loading" ? "status" : "alert") : undefined} className="flex gap-4 rounded-2xl border border-lilac-200 bg-white p-5">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${t.icon}`}><s.icon width={16} height={16} className={state === "loading" ? "animate-pulse" : undefined} /></span>
      <span>
        <span className={`block text-[10px] font-semibold uppercase tracking-wide ${t.label}`}>{s.label}</span>
        <span className="mt-0.5 block font-semibold">{s.title}</span>
        <span className="mt-1 block text-[12px] text-muted">{s.text}</span>
        {extra}
      </span>
    </div>
  );
}

export function LostTokenCard() {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-lilac-300 bg-lilac-200 p-6">
      <div className="flex max-w-2xl gap-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-plum-800"><Help width={16} height={16} /></span>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-plum-800">Lost-token guidance</p>
          <p className="mt-0.5 font-semibold text-plum-950">If you no longer have your private token</p>
          <p className="mt-1 text-[12px] text-plum-900/80">
            Because Mela does not require an account or personal identity, lost tokens cannot always be recovered. You can contact any Ethiopian support institution directly through the Support Directory or start a new assistance request at any time.
          </p>
        </div>
      </div>
      <Link href="/support" className={`${btn.secondary} text-[12px]`}>Request New Assistance</Link>
    </div>
  );
}

