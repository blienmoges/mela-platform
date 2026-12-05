"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/Logo";
import { getInstitution } from "@/lib/institutions";

export function HelperShell({ institutionId, onSignOut, children }: { institutionId?: string; onSignOut?: () => void; children: ReactNode }) {
  const inst = institutionId ? getInstitution(institutionId) : undefined;
  return (
    <>
      <header className="border-b border-lilac-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
          <Link href="/helpers" className="flex items-center gap-2.5">
            <LogoMark size={30} title="" />
            <span className="leading-tight">
              <span className="block text-[14px] font-semibold text-plum-900"><span translate="no">Mela <span className="font-normal">መላ</span></span></span>
              <span className="block text-[11px] text-muted">Helper Portal</span>
            </span>
          </Link>
          {inst && (
            <div className="flex items-center gap-4 text-[12px]">
              <span className="hidden text-muted sm:inline">{inst.name}</span>
              <button onClick={onSignOut} className="rounded-md border border-lilac-200 px-3 py-1.5 font-medium hover:border-plum-600">Sign out</button>
            </div>
          )}
        </div>
      </header>
      <main className="flex-1 bg-lilac-50">{children}</main>
    </>
  );
}
