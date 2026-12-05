"use client";

import { useState } from "react";
import { useDisguise } from "@/lib/disguise";

/** Turn disguise mode on or off for this device. */
export function DisguiseSettings() {
  const { state, enable, disable } = useDisguise();
  const [pin, setPin] = useState("");
  const [decoy, setDecoy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const field = "mt-1.5 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2 font-mono text-[14px] tracking-widest focus:border-plum-600 focus:outline-none";
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 8);

  if (state === "unlocked") {
    return (
      <section className="rounded-2xl border border-emerald-200 bg-white p-7">
        <h2 className="text-lg font-semibold">Disguise is on</h2>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          On this device, Mela opens as a recipe site called Enat&apos;s Kitchen. To come back, type your secret PIN in its recipe search.
          Your decoy PIN opens a page of saved recipes.
        </p>
        <button onClick={disable} className="mt-4 rounded-lg border border-lilac-200 px-4 py-2 text-[13px] font-medium hover:border-plum-600">Turn off disguise</button>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-lilac-200 bg-white p-7">
      <h2 className="text-lg font-semibold">Disguise Mela on this phone</h2>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        If someone may check your phone, Mela can look like an ordinary recipe site. Only your secret PIN, typed in the recipe search, opens Mela.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (pin.length < 4) return setError("Choose a secret PIN of at least 4 digits.");
          if (decoy && decoy === pin) return setError("The decoy PIN must be different from your secret PIN.");
          setError(null);
          await enable(pin, decoy || undefined);
          setPin("");
          setDecoy("");
        }}
        className="mt-4 space-y-3"
      >
        <label className="block text-[12px] font-semibold">
          Secret PIN (opens Mela)
          <input inputMode="numeric" autoComplete="off" value={pin} onChange={(e) => setPin(digits(e.target.value))} placeholder="4–8 digits" className={field} />
        </label>
        <label className="block text-[12px] font-semibold">
          Decoy PIN (optional)
          <input inputMode="numeric" autoComplete="off" value={decoy} onChange={(e) => setDecoy(digits(e.target.value))} placeholder="4–8 digits" className={field} />
          <span className="mt-1 block text-[11px] font-normal text-muted">If someone forces you to unlock it, give this PIN. It opens a page of saved recipes.</span>
        </label>
        {error && <p role="alert" className="text-[12px] text-red-700">{error}</p>}
        <button type="submit" className="w-full rounded-lg bg-plum-800 px-4 py-2.5 text-[13px] font-medium text-white hover:bg-plum-900">Turn on disguise</button>
        <p className="text-[11px] text-muted">Your PINs are never stored as written, only as a scrambled code on this device.</p>
      </form>
    </section>
  );
}
