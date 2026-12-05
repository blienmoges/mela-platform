"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/Logo";
import { Lock } from "@/components/icons";
import { btn } from "@/components/ui";
import { useAdmin } from "@/lib/admin";

function ExternalIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />
    </svg>
  );
}

export function AdminShell({ active, children }: { active: "partners" | "resources"; children: ReactNode }) {
  const router = useRouter();
  const { signedIn, signOut } = useAdmin();
  const link = (key: typeof active, href: string, label: string) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`border-b-2 py-1 ${active === key ? "border-plum-700 font-medium text-plum-800" : "border-transparent text-muted hover:text-plum-800"}`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <header className="border-b border-lilac-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
          <Link href="/admin/partners" className="flex items-center gap-2.5">
            <LogoMark size={30} title="" />
            <span className="leading-tight">
              <span className="block text-[14px] font-semibold text-plum-900"><span translate="no">Mela <span className="font-normal">መላ</span></span></span>
              <span className="block text-[11px] text-muted">Admin Console</span>
            </span>
            <span className="rounded-full bg-lilac-200 px-2 py-0.5 text-[10px] font-medium text-plum-800">Admin</span>
          </Link>
          {signedIn && (
            <nav aria-label="Admin" className="hidden gap-6 text-[13px] sm:flex">
              {link("partners", "/admin/partners", "Partner Approvals")}
              {link("resources", "/admin/resources", "Manage Resources")}
            </nav>
          )}
          <div className="flex items-center gap-2">
            <Link href="/" className="inline-flex items-center gap-1.5 rounded-md border border-lilac-200 px-3 py-1.5 text-[12px] hover:border-plum-600">
              <ExternalIcon /> View Public Site
            </Link>
            {signedIn && (
              <button onClick={() => { signOut(); router.push("/admin"); }} className="rounded-md px-3 py-1.5 text-[12px] text-muted hover:bg-lilac-100 hover:text-ink">
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1 bg-lilac-50">
        {signedIn ? (
          children
        ) : (
          <div className="mx-auto max-w-md px-6 py-20 text-center">
            <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-lilac-200 text-plum-800"><Lock width={18} height={18} /></span>
            <h1 className="mt-4 text-xl font-bold">Admin sign-in required</h1>
            <p className="mt-2 text-sm text-muted">Sign in to review partner organizations and manage public resources.</p>
            <Link href="/admin" className={`${btn.primary} mt-6`}>Go to Sign In</Link>
          </div>
        )}
      </main>
    </>
  );
}
