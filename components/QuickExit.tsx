"use client";

import { usePathname } from "next/navigation";
import { isStaffPath, quickExit } from "@/lib/disguise";

/** Always-visible Quick Exit. Also: press Esc three times anywhere. */
export function QuickExit() {
  if (isStaffPath(usePathname())) return null;
  return (
    <button
      type="button"
      onClick={quickExit}
      title="Leave this site now (or press Esc three times)"
      className="fixed bottom-5 right-5 z-[90] inline-flex items-center gap-2 rounded-full bg-red-700 px-5 py-3 text-[13px] font-semibold text-white shadow-lg ring-4 ring-white hover:bg-red-800 focus:outline-none focus-visible:ring-red-300"
    >
      <span aria-hidden>✕</span> Quick Exit
    </button>
  );
}
