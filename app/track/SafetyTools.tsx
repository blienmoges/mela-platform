"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import type { Referral } from "@/lib/referrals";
import { btn, card } from "@/components/ui";

/**
 * Danger word: if someone forces her to withdraw, she picks "Other" as the reason and types this word.
 * Everything she (and they) see says "withdrawn"; the centre is alerted and quietly keeps helping.
 */
export function DangerWord({ r }: { r: Referral }) {
  const [word, setWord] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  return (
    <section className={card}>
      <h2 className="font-semibold">Danger word</h2>
      <p className="mt-2 text-[12px] text-muted">
        If someone ever forces you to cancel this request, choose <strong className="text-ink">Other</strong> as the reason and type this word.
        Mela will show the request as withdrawn, but the centre will quietly keep helping you.
      </p>
      {state === "saved" ? (
        <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-900">Danger word saved. Only you know it.</p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (word.trim().length < 3) return;
            setState("saving");
            try {
              await api("/me/safety/danger-word", { method: "PUT", token: r.token, json: { danger_word: word.trim() } });
              setWord("");
              setState("saved");
            } catch {
              setState("error");
            }
          }}
          className="mt-3 flex gap-2"
        >
          <label htmlFor="danger-word" className="sr-only">Danger word</label>
          <input id="danger-word" type="password" autoComplete="off" value={word} onChange={(e) => setWord(e.target.value)} placeholder="An ordinary word, e.g. mango" className="min-w-0 flex-1 rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2 text-[13px] focus:border-plum-600 focus:outline-none" />
          <button disabled={state === "saving" || word.trim().length < 3} className={`${btn.primary} disabled:opacity-60`}>Save</button>
        </form>
      )}
      {state === "error" && <p role="alert" className="mt-2 text-[12px] text-red-700">Could not save. Try a different word.</p>}
    </section>
  );
}

const answers = [
  { id: "yes", label: "Yes" },
  { id: "partly", label: "Partly" },
  { id: "no", label: "No" },
] as const;

/** "Did you get the help you needed?" Her answer is anonymous in the statistics leaders see. */
export function DidYouGetHelp({ r }: { r: Referral }) {
  const [answer, setAnswer] = useState<string | null>(r.outcome ?? null);
  const [alternatives, setAlternatives] = useState<{ id: string; name: string }[]>([]);
  const send = async (outcome: string) => {
    setAnswer(outcome);
    try {
      const res = await api<{ alternatives: { id: string; name: string }[] }>(`/me/referrals/${r.apiId}/outcome`, { token: r.token, json: { outcome } });
      setAlternatives(res.alternatives);
    } catch {}
  };
  return (
    <section className="rounded-2xl border border-plum-200 bg-white p-6">
      <h2 className="font-semibold">Did you get the help you needed?</h2>
      <p className="mt-1 text-[12px] text-muted">Your answer is anonymous. It shows where help is missing so it can be fixed.</p>
      <div className="mt-3 flex gap-2">
        {answers.map((a) => (
          <button key={a.id} onClick={() => send(a.id)} aria-pressed={answer === a.id}
            className={`rounded-full px-4 py-1.5 text-[13px] font-medium ${answer === a.id ? "bg-plum-800 text-white" : "border border-lilac-200 hover:border-plum-600"}`}>
            {a.label}
          </button>
        ))}
      </div>
      {answer === "yes" && <p className="mt-3 text-[12px] text-emerald-800">We are glad. You can come back anytime if you need more support.</p>}
      {(answer === "no" || answer === "partly") && (
        <div className="mt-3 text-[12px]">
          <p className="text-muted">We are sorry. You can send your request to another institution without telling your story again:</p>
          <ul className="mt-2 space-y-1">
            {alternatives.map((a) => (
              <li key={a.id}><Link href={`/support/${a.id}`} className="font-medium text-plum-800 hover:underline">{a.name} →</Link></li>
            ))}
            <li><Link href="/support" className="font-medium text-plum-800 hover:underline">Browse all support →</Link></li>
          </ul>
        </div>
      )}
    </section>
  );
}
