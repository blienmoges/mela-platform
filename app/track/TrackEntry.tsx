"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Key } from "@/components/icons";
import { btn, card } from "@/components/ui";
import { DEMO_TOKEN, useReferrals } from "@/lib/referrals";
import { AccessStateCard, type AccessState } from "./shared";

export function TrackEntry() {
  const router = useRouter();
  const { unlock, referrals, lockedUntil, loadSample } = useReferrals();
  const [code, setCode] = useState("");
  const [show, setShow] = useState(false);
  const [state, setState] = useState<AccessState | null>(null);
  const [wait, setWait] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sessionCount = referrals.filter((r) => !r.demo).length;

  useEffect(() => () => clearTimeout(timer.current), []);

  // Count down the rate-limit pause.
  useEffect(() => {
    if (state !== "rate-limit") return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setWait(left);
      if (left === 0) setState(null);
    };
    const id = setInterval(tick, 1000);
    tick();
    return () => clearInterval(id);
  }, [state, lockedUntil]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || state === "loading" || state === "rate-limit") return;
    setState("loading");
    // Brief pause so the check feels deliberate and failures are not instantly enumerable.
    timer.current = setTimeout(async () => {
      const res = await unlock(code);
      if (res.ok) {
        setCode("");
        setState(null);
        router.push(res.referral.withdrawnAt ? "/track/withdrawn" : "/track/status");
      } else {
        setState(res.reason);
      }
    }, 700);
  };

  return (
    <div className="mx-auto grid max-w-5xl items-start gap-6 px-6 py-12 md:grid-cols-[1.3fr_1fr]">
      <div className="space-y-4">
        <section className={card}>
          <h1 className="text-2xl font-bold tracking-tight">Track My Request</h1>
          <p className="mt-2 text-[14px] text-muted">Enter your private access code to see your request progress and messages from your chosen support centre.</p>
          <form onSubmit={submit} className="mt-5">
            <label htmlFor="code" className="text-[12px] font-semibold">Private access code</label>
            <div className="mt-1.5 flex items-center gap-2 rounded-md border border-lilac-200 bg-lilac-50 px-3 focus-within:border-plum-600">
              <Key width={15} height={15} className="text-plum-700" />
              <input
                id="code"
                type={show ? "text" : "password"}
                value={code}
                onChange={(e) => { setCode(e.target.value); if (state === "invalid") setState(null); }}
                autoComplete="off"
                spellCheck={false}
                placeholder="MELA-XXXX-XXXX-XXXX-XXXX-XXXX"
                className="min-w-0 flex-1 bg-transparent py-2.5 font-mono text-[14px] tracking-wider focus:outline-none"
              />
              <button type="button" onClick={() => setShow((s) => !s)} className="text-[11px] font-medium text-plum-800">{show ? "Hide" : "Show"}</button>
            </div>
            <button type="submit" disabled={!code.trim() || state === "loading" || state === "rate-limit"} className={`${btn.primary} mt-5`}>
              View My Request <ArrowRight width={14} height={14} />
            </button>
          </form>
        </section>

        {state && (
          <AccessStateCard
            state={state}
            extra={state === "rate-limit" && wait > 0 ? <span className="mt-1 block text-[12px] font-medium text-red-700">Try again in {wait}s.</span> : undefined}
          />
        )}

        <p className="text-[12px] text-muted">
          Demo: <button type="button" onClick={async () => { const t = await loadSample(); if (t) { setCode(t); setShow(true); } }} className="font-medium text-plum-800 underline">{DEMO_TOKEN}</button> (creates a sample request already in progress).
          {sessionCount > 0 && <> You also have <Link href="/track/requests" className="font-medium text-plum-800 underline">{sessionCount} request{sessionCount > 1 ? "s" : ""} from this session</Link>.</>}
        </p>
      </div>

      <aside className="space-y-4">
        <section className={card}>
          <h2 className="font-semibold">Your privacy is protected</h2>
          <p className="mt-2 text-[12px] text-muted">No account is needed. Your private code is never saved on this device automatically, and messages from your support centre are always safely worded.</p>
        </section>
        <section className={card}>
          <h2 className="font-semibold">Lost your code?</h2>
          <p className="mt-2 text-[12px] text-muted">You can always reach out to support centres directly from the directory without a code.</p>
          <div className="mt-3 flex flex-col gap-1.5 text-[12px] font-medium text-plum-800">
            <Link href="/support" className="hover:underline">Browse Support Directory →</Link>
            <Link href="/track/help" className="hover:underline">Access states &amp; lost-token guidance →</Link>
          </div>
        </section>
      </aside>
    </div>
  );
}
