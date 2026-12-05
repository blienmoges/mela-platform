"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { isStaffPath, useDisguise } from "@/lib/disguise";
import { CoverSite } from "./CoverSite";

/** Decides, per page, whether the recipe-site cover is shown. Staff pages are never covered. */
function Cover() {
  const { state } = useDisguise();
  const pathname = usePathname();
  const covered = state === "locked" && !isStaffPath(pathname);

  useEffect(() => {
    if (state === "pending") return; // keep whatever the boot script decided until we know
    const html = document.documentElement;
    if (covered) html.setAttribute("data-cover", "");
    else html.removeAttribute("data-cover");
  }, [state, covered]);

  return covered ? <CoverSite /> : null;
}

/** Wraps Mela: while disguise mode is locked, Mela is hidden (CSS) and the cover is shown instead. */
export function DisguiseGate({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="mela-app contents">{children}</div>
      <Suspense fallback={null}>
        <Cover />
      </Suspense>
    </>
  );
}
