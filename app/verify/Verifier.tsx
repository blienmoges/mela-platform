"use client";

/**
 * Public evidence verifier for courts, lawyers and investigators. The file is fingerprinted in this
 * browser and never uploaded; only the 64-character fingerprint is looked up in Mela's ledger.
 */
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { btn, card } from "@/components/ui";
import { Alert, CheckCircle, Lock, Shield, Upload } from "@/components/icons";
import { ethTime, fetchProof, recomputeEntry, sha256Hex, shortHash, type Proof } from "@/lib/proof";

const HEX = "0123456789abcdef";

/** The fingerprint "settles" from noise into the real value: shows that every byte counts. */
function Scramble({ value, onDone }: { value: string; onDone?: () => void }) {
  const [shown, setShown] = useState(() => value.replace(/./g, "0"));
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    let frame = 0;
    const total = 36;
    const t = setInterval(() => {
      frame++;
      const settled = Math.floor((frame / total) * value.length);
      setShown(value.slice(0, settled) + Array.from({ length: value.length - settled }, () => HEX[Math.floor(Math.random() * 16)]).join(""));
      if (frame >= total) {
        clearInterval(t);
        setShown(value);
        done.current?.();
      }
    }, 28);
    return () => clearInterval(t);
  }, [value]);
  return <span className="break-all font-mono">{shown}</span>;
}

function ChainLink({ label, hash, highlight }: { label: string; hash: string | null; highlight?: boolean }) {
  return (
    <div className={`min-w-0 flex-1 rounded-xl border p-3 text-center ${highlight ? "border-emerald-500 bg-emerald-50 shadow-[0_0_0_4px_rgba(16,185,129,0.15)]" : "border-lilac-200 bg-white"}`}>
      <p className={`text-[10px] font-semibold uppercase tracking-wide ${highlight ? "text-emerald-800" : "text-muted"}`}>{label}</p>
      <p className="mt-1 truncate font-mono text-[11px]">{hash ? shortHash(hash, 8) : "next file recorded will link here"}</p>
    </div>
  );
}

type Phase = { kind: "idle" } | { kind: "hashing"; name: string; sha: string; tampered: boolean } | { kind: "result"; name: string; proof: Proof; tampered: boolean };

export function Verifier() {
  const params = useSearchParams();
  const expected = (params.get("h") ?? "").toLowerCase();
  const [certProof, setCertProof] = useState<Proof | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [drag, setDrag] = useState(false);
  const [math, setMath] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pendingProof = useRef<Promise<Proof> | null>(null);
  const verdictRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (/^[0-9a-f]{64}$/.test(expected)) fetchProof(expected).then(setCertProof).catch(() => undefined);
  }, [expected]);

  const check = useCallback(async (name: string, data: ArrayBuffer, tampered = false) => {
    setError(null);
    setMath(null);
    const sha = await sha256Hex(data);
    pendingProof.current = fetchProof(sha);
    setPhase({ kind: "hashing", name, sha, tampered });
  }, []);

  const settle = useCallback(async () => {
    const pending = pendingProof.current;
    if (!pending) return;
    try {
      const proof = await pending;
      setPhase((p) => (p.kind === "hashing" ? { kind: "result", name: p.name, proof, tampered: p.tampered } : p));
      requestAnimationFrame(() => verdictRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    } catch {
      setError("Mela's ledger could not be reached. Check the connection and try again.");
      setPhase({ kind: "idle" });
    }
  }, []);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const data = await file.arrayBuffer();
    setBytes(data);
    check(file.name, data);
  };

  const tamper = () => {
    if (!bytes || phase.kind !== "result") return;
    const copy = new Uint8Array(bytes.slice(0));
    const i = Math.floor(copy.length / 2);
    copy[i] = copy[i] ^ 1; // flip a single bit in the middle of the file
    check(phase.name, copy.buffer, true);
  };

  const result = phase.kind === "result" ? phase.proof : null;
  const matchesCert = result && expected ? result.sha256 === expected : null;
  const ok = !!result?.recorded && result.chain.valid && matchesCert !== false;

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-plum-800">For courts, lawyers and investigators</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">Was this evidence changed?</h1>
      <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">
        When a survivor attaches a photo, voice note or video to Mela, its fingerprint is sealed into a public, tamper-evident ledger that same minute. Drop the file here to prove it is exactly what was recorded, and when. She never has to prove it again.
      </p>

      {expected && (
        <section className={`${card} mt-6`}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Certificate being checked</p>
          <p className="mt-1 break-all font-mono text-[12px]">{expected}</p>
          {certProof && (
            <p className={`mt-2 text-[13px] ${certProof.recorded ? "text-emerald-800" : "text-red-700"}`}>
              {certProof.recorded && certProof.recorded_at
                ? `Recorded in Mela's ledger on ${ethTime(certProof.recorded_at)}. Drop the file below to confirm it is the same one.`
                : "This fingerprint is not in Mela's ledger. The certificate is not valid."}
            </p>
          )}
        </section>
      )}

      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files[0]); }}
        className={`mt-6 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${drag ? "border-plum-700 bg-lilac-100" : "border-lilac-300 bg-white hover:border-plum-600"}`}
      >
        <span className="grid h-12 w-12 place-items-center rounded-full bg-lilac-200 text-plum-800"><Upload width={22} height={22} /></span>
        <span className="mt-3 text-[15px] font-semibold">Drop the photo, voice note, video or document here</span>
        <span className="mt-1 text-[12px] text-muted">or click to choose a file</span>
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-lilac-100 px-3 py-1 text-[11px] text-plum-900">
          <Lock width={12} height={12} /> The file never leaves this device. Only its fingerprint is checked.
        </span>
        <input type="file" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
      {error && <p role="alert" className="mt-3 text-[13px] text-red-700">{error}</p>}

      {phase.kind !== "idle" && (
        <section className={`${card} mt-6`} aria-live="polite">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            {phase.kind === "hashing" ? "Computing fingerprint on this device…" : "Fingerprint (SHA-256)"}{phase.tampered ? " — one bit changed" : ""}
          </p>
          <p className="mt-1 text-[13px]">
            {phase.kind === "hashing" ? <Scramble value={phase.sha} onDone={settle} /> : <span className="break-all font-mono">{phase.proof.sha256}</span>}
          </p>
        </section>
      )}

      {result && phase.kind === "result" && (
        <>
          <section ref={verdictRef} className={`mt-6 overflow-hidden rounded-2xl border-2 ${ok ? "border-emerald-500 bg-emerald-50" : "border-red-500 bg-red-50"}`}>
            <div className="flex items-start gap-4 p-6">
              <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full text-white ${ok ? "bg-emerald-600" : "bg-red-600"}`}>
                {ok ? <CheckCircle width={30} height={30} /> : <Alert width={30} height={30} />}
              </span>
              <div>
                <h2 className={`text-2xl font-bold ${ok ? "text-emerald-900" : "text-red-900"}`}>
                  {ok ? "Unaltered. Verified." : matchesCert === false && result.recorded ? "Not the file on this certificate" : "No match: this file is not what was recorded"}
                </h2>
                <p className={`mt-1 text-[14px] ${ok ? "text-emerald-900/85" : "text-red-900/85"}`}>
                  {ok && result.recorded_at
                    ? `This exact file was recorded by Mela on ${ethTime(result.recorded_at)}. Not one byte has changed since.`
                    : phase.tampered
                      ? "One single bit was changed, and the fingerprint is completely different. Any edit, crop, filter or re-save is detected the same way."
                      : "This file is not identical to any file recorded in Mela's ledger. If it was edited, cropped, compressed or re-saved, even by one pixel, its fingerprint changes."}
                </p>
              </div>
            </div>
            {ok && result.entry && (
              <div className="border-t border-emerald-200 bg-white/70 p-6">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-900">Its place in the ledger</p>
                <div className="mt-3 flex items-center gap-2">
                  <ChainLink label={result.entry.seq > 1 ? `Record #${result.entry.seq - 1}` : "Start of the ledger"} hash={result.entry.prev_hash} />
                  <span aria-hidden="true" className="text-emerald-600">→</span>
                  <ChainLink label={`Record #${result.entry.seq}: this file`} hash={result.entry.entry_hash} highlight />
                  <span aria-hidden="true" className="text-emerald-600">→</span>
                  <ChainLink label={result.entry.next_hash ? `Record #${result.entry.seq + 1}` : "Newest record"} hash={result.entry.next_hash} />
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-[12px] text-emerald-900">
                  <Shield width={14} height={14} />
                  {result.chain.valid
                    ? result.chain.total === 1
                      ? "The ledger recomputes correctly. Changing this record would break every link added after it."
                      : `All ${result.chain.total} records in the ledger recompute correctly. Changing any earlier record would break every link after it.`
                    : `Warning: the ledger chain is broken at record #${result.chain.broken_at_seq}.`}
                </p>
              </div>
            )}
          </section>

          <div className="mt-4 flex flex-wrap gap-3">
            {ok && result.entry && (
              <button onClick={async () => setMath(await recomputeEntry(result))} className={btn.secondary}>
                Check the maths yourself
              </button>
            )}
            {ok && bytes && !phase.tampered && (
              <button onClick={tamper} className={btn.soft}>
                Tamper test: change one bit and check again
              </button>
            )}
            {phase.tampered && bytes && (
              <button onClick={() => check(phase.name, bytes)} className={btn.soft}>
                Check the original again
              </button>
            )}
          </div>

          {math !== null && result.entry && result.recorded_at && (
            <section className={`${card} mt-4`}>
              <p className="text-[12px] font-semibold">Recomputed in this browser, without trusting Mela:</p>
              <p className="mt-2 font-mono text-[11px] text-muted">SHA-256( previous record | file fingerprint | time recorded )</p>
              <p className="mt-1 break-all font-mono text-[11px]">
                SHA-256( {shortHash(result.entry.prev_hash)} | {shortHash(result.sha256)} | {result.recorded_at} )
              </p>
              <p className={`mt-2 text-[13px] font-semibold ${math ? "text-emerald-800" : "text-red-700"}`}>
                {math ? `= ${shortHash(result.entry.entry_hash)} ✓ matches the ledger record` : "✗ does not match the ledger record"}
              </p>
            </section>
          )}
        </>
      )}

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          ["Nothing is uploaded", "The fingerprint is computed on your device. The file itself never leaves it."],
          ["Nothing identifies her", "The ledger holds only fingerprints and times. No name, case or file can be read from it."],
          ["Anyone can check it", "Each record is linked to the one before it, so no one, including Mela, can quietly change the past."],
        ].map(([t, d]) => (
          <div key={t} className={card}>
            <p className="text-[13px] font-semibold">{t}</p>
            <p className="mt-1 text-[12px] text-muted">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
