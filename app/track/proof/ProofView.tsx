"use client";

/**
 * Her evidence certificates: one per file she attached. Each carries the file's fingerprint, the
 * moment Mela recorded it, its ledger record and a QR code that opens the public verifier. The
 * printed certificate holds no name, story or file name, so it is safe to hand to a lawyer or court.
 */
import QRCode from "qrcode";
import Link from "next/link";
import { useEffect, useState } from "react";
import { btn, card } from "@/components/ui";
import { Shield } from "@/components/icons";
import { api } from "@/lib/api";
import { ethTime, verifyUrl, type Certificate } from "@/lib/proof";
import type { Referral } from "@/lib/referrals";
import { BackToStatus, RequireReferral } from "../shared";

type Item = Certificate & { filename?: string; mime?: string; qr: string };

const kindOf = (mime?: string) => (mime?.startsWith("audio") ? "Voice note / audio" : mime?.startsWith("video") ? "Video" : mime?.startsWith("image") ? "Photo / screenshot" : "Document");
const size = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function Certificates({ r }: { r: Referral }) {
  const [items, setItems] = useState<Item[] | null>(null);
  useEffect(() => {
    const headers = { token: r.token };
    Promise.all([
      api<{ certificates: Certificate[] }>("/me/evidence/certificates", headers),
      api<{ evidence_id: string; filename?: string; mime?: string }[]>("/me/evidence", headers),
    ])
      .then(async ([c, list]) => {
        const meta = new Map(list.map((e) => [e.evidence_id, e]));
        const out = await Promise.all(
          c.certificates.map(async (x) => ({
            ...x,
            filename: meta.get(x.evidence_id)?.filename,
            mime: meta.get(x.evidence_id)?.mime,
            qr: await QRCode.toDataURL(verifyUrl(x.sha256), { margin: 1, width: 220, color: { dark: "#3b0a57", light: "#ffffff" } }),
          })),
        );
        setItems(out);
      })
      .catch(() => setItems([]));
  }, [r.token]);

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="print:hidden">
        <BackToStatus />
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Court-ready proof for your files</h1>
        <p className="mt-2 max-w-2xl text-[13px] text-muted">
          The moment you attached each file, Mela sealed its fingerprint into a public, tamper-proof record. If you ever go to a lawyer or court, this certificate proves the file is real and unchanged since that day. You will not need to prove it yourself.
        </p>
        <p className="mt-3 rounded-lg border border-lilac-200 bg-white px-4 py-2.5 text-[12px] text-muted">
          The printed certificate shows no name, no story and no file name. Only the file itself can match it.
        </p>
      </div>

      {items === null && <p className="mt-8 text-[13px] text-muted">Loading your certificates…</p>}
      {items?.length === 0 && (
        <section className={`${card} mt-8 text-center print:hidden`}>
          <p className="font-semibold">No files attached to this request</p>
          <p className="mt-1 text-[13px] text-muted">Photos, screenshots, voice notes or videos you attach to a report get a certificate here automatically.</p>
          <Link href="/report" className={`${btn.primary} mt-4`}>Start a report</Link>
        </section>
      )}

      {!!items?.length && (
        <>
          <button onClick={() => window.print()} className={`${btn.primary} mt-6 print:hidden`}>Print or save as PDF</button>
          <div id="proof-print" className="mt-6 space-y-6">
            {items.map((c) => (
              <article key={c.evidence_id} className="break-inside-avoid rounded-2xl border-2 border-plum-800 bg-white p-7">
                <div className="flex flex-wrap items-start justify-between gap-6">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-plum-800">
                      <Shield width={14} height={14} /> Mela Evidence Integrity Certificate
                    </p>
                    <h2 className="mt-2 text-xl font-bold">{kindOf(c.mime)} • {size(c.size_bytes)}</h2>
                    <p className="mt-1 text-[12px] text-muted print:hidden">Your file: {c.filename ?? "attachment"} (not printed)</p>
                    <dl className="mt-5 grid gap-3 text-[12px] sm:grid-cols-2">
                      <div><dt className="text-muted">Recorded</dt><dd className="font-semibold">{ethTime(c.recorded_at)}</dd></div>
                      <div><dt className="text-muted">Ledger record</dt><dd className="font-semibold">#{c.ledger_seq}</dd></div>
                      <div className="sm:col-span-2"><dt className="text-muted">File fingerprint (SHA-256)</dt><dd className="break-all font-mono text-[11px]">{c.sha256}</dd></div>
                      <div className="sm:col-span-2"><dt className="text-muted">Ledger record hash</dt><dd className="break-all font-mono text-[11px]">{c.entry_hash}</dd></div>
                    </dl>
                  </div>
                  <figure className="text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.qr} alt="QR code that opens the public verifier for this file" width={150} height={150} className="rounded-lg border border-lilac-200" />
                    <figcaption className="mt-1 text-[10px] text-muted">Scan to verify</figcaption>
                  </figure>
                </div>
                <p className="mt-5 border-t border-lilac-200 pt-3 text-[11px] text-muted">
                  To verify: scan the code or open {typeof window === "undefined" ? "" : window.location.origin}/verify and drop the original file. Its fingerprint is computed on the checker&apos;s own device and compared with this record. Any change to the file, even one pixel, gives a different fingerprint.
                </p>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function ProofView() {
  return <RequireReferral>{(r) => <Certificates r={r} />}</RequireReferral>;
}
