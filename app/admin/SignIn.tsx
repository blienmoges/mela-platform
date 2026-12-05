"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/Logo";
import { ArrowLeft, ArrowRight, Info } from "@/components/icons";
import { btn } from "@/components/ui";
import { PREVIEW_ADMIN, useAdmin } from "@/lib/admin";

function Eye({ off }: { off: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  );
}

export function SignIn() {
  const router = useRouter();
  const { signIn } = useAdmin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState(false);
  const field = "mt-1.5 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none";

  return (
    <main className="flex flex-1 items-center justify-center bg-lilac-50 px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <span className="inline-block"><LogoMark size={40} title="" /></span>
          <h1 className="mt-3 text-xl font-bold"><span translate="no">Mela <span className="font-normal">መላ</span></span> Admin</h1>
          <p className="mt-1 text-[13px] text-muted">Sign in to review partner organizations and manage public resources.</p>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await signIn(email, password)) {
              setPassword("");
              router.push("/admin/partners");
            } else setError(true);
          }}
          className="mt-6 rounded-2xl border border-lilac-200 bg-white p-5"
        >
          <label className="block text-[12px] font-semibold">
            Admin Email
            <input type="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); setError(false); }} className={field} required />
          </label>
          <label className="mt-4 block text-[12px] font-semibold">
            Password
            <span className="relative block">
              <input type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setError(false); }} className={`${field} pr-10`} required />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 mt-[3px] -translate-y-1/2 text-muted hover:text-plum-800">
                <Eye off={show} />
              </button>
            </span>
          </label>
          {error && <p role="alert" className="mt-3 text-[12px] text-red-700">Email or password is incorrect.</p>}
          <button type="submit" className={`${btn.primary} mt-5 w-full`}>Sign In to Console <ArrowRight width={14} height={14} /></button>
        </form>
        <p className="mt-4 flex gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-[11px] text-amber-900">
          <Info width={13} height={13} className="mt-px shrink-0" />
          <span>
            Demo console account for judging (sessions are signed and expire after 8 hours):{" "}
            <span className="font-mono">{PREVIEW_ADMIN.email}</span> / <span className="font-mono">{PREVIEW_ADMIN.password}</span>
          </span>
        </p>
        <Link href="/" className="mt-5 flex items-center justify-center gap-1.5 text-[12px] text-muted hover:text-plum-800">
          <ArrowLeft width={13} height={13} /> Return to Mela Public Site
        </Link>
      </div>
    </main>
  );
}
