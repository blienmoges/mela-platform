/**
 * Court-ready proof.
 *
 * Every file a survivor attaches is fingerprinted (SHA-256) and written into Mela's public,
 * hash-chained ledger the moment it arrives. Months later a lawyer or judge can check that a file
 * is exactly the one recorded, and when, without trusting Mela's word: the fingerprint is computed
 * in their own browser (the file is never uploaded) and the ledger entry can be recomputed by hand.
 * Only fingerprints are public: no file, case or person can be identified from them.
 */
import { api } from "./api";

export type Proof = {
  sha256: string;
  recorded: boolean;
  recorded_at?: string;
  entry?: { seq: number; prev_hash: string; entry_hash: string; next_hash: string | null; formula: string };
  chain: { valid: boolean; total: number; entries?: number; broken_at_seq?: number };
};

export type Certificate = {
  evidence_id: string;
  sha256: string;
  size_bytes: number;
  ledger_seq: number;
  recorded_at: string;
  entry_hash: string;
  prev_hash: string;
};

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

export const sha256Hex = async (data: BufferSource) => hex(await crypto.subtle.digest("SHA-256", data));
export const sha256File = async (file: Blob) => sha256Hex(await file.arrayBuffer());
export const sha256Text = (text: string) => sha256Hex(new TextEncoder().encode(text));

export const fetchProof = (sha: string) => api<Proof>(`/ledger/proof/${sha}`);

/** Recompute the ledger entry in this browser: SHA-256(prev_hash | file_sha256 | recorded_at). */
export async function recomputeEntry(p: Proof) {
  if (!p.entry || !p.recorded_at) return false;
  return (await sha256Text(`${p.entry.prev_hash}|${p.sha256}|${p.recorded_at}`)) === p.entry.entry_hash;
}

/** Dates are shown in Ethiopian time, the way a court in Ethiopia would read them. */
export const ethTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Africa/Addis_Ababa", dateStyle: "long", timeStyle: "medium" }) + " (EAT)";

export const shortHash = (h: string, n = 10) => `${h.slice(0, n)}…${h.slice(-6)}`;

export const verifyUrl = (sha: string) => `${typeof window === "undefined" ? "" : window.location.origin}/verify?h=${sha}`;
