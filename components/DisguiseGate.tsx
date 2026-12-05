"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useDisguise } from "@/lib/disguise";
import { CoverSite } from "./CoverSite";

/** Shows the recipe-site cover instead of Mela while disguise mode is locked. Admin pages are exempt. */
export function DisguiseGate({ children }: { children: ReactNode }) {
  const { state } = useDisguise();
  const pathname = usePathname();
  const covered = state === "locked" && !pathname.startsWith("/admin");

  useEffect(() => {
    if (state === "pending") return; // keep whatever the boot script decided until we know
    const html = document.documentElement;
    if (covered) html.setAttribute("data-cover", "");
    else html.removeAttribute("data-cover");
  }, [state, covered]);

  return (
    <>
      <div className="mela-app contents">{children}</div>
      {covered && <CoverSite />}
    </>
  );
}
