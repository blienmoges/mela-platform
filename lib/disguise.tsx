"use client";

/**
 * Disguise mode and Quick Exit: protection for a survivor whose phone may be checked.
 *
 * Disguise: once she turns it on (Urgent Safety page), every visit to Mela on this device opens as an
 * ordinary recipe site. Typing her secret PIN in the recipe search unlocks Mela for this tab only.
 * A second, decoy PIN opens a believable "saved recipes" page, so if someone forces her to unlock
 * the site, they see nothing about Mela.
 *
 * Nothing readable is stored: only salted SHA-256 hashes of the PINs, under a neutral key name.
 * Quick Exit (button, or Esc three times) re-locks the disguise and replaces the page with a news
 * site, so the Back button does not return to Mela.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

const SETTINGS_KEY = "rb-settings"; // neutral name: "recipe box settings"
const SESSION_KEY = "rb-s";
export const EXIT_URL = "https://www.bbc.com/amharic";

/** Staff areas (admin console, helper portal) are never disguised and have no Quick Exit. */
export const isStaffPath = (path: string) => path.startsWith("/admin") || path.startsWith("/helpers");

type Settings = { v: 1; salt: string; pin: string; decoy?: string };
export type CoverState = "pending" | "off" | "locked" | "unlocked";

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

function readSettings(): Settings | null {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? (JSON.parse(raw) as Settings) : null;
  } catch {
    return null;
  }
}

/** Leave Mela immediately: lock the disguise, drop this tab's state, and replace the page. */
export function quickExit() {
  try {
    sessionStorage.clear();
  } catch {}
  window.location.replace(EXIT_URL);
}

type Ctx = {
  state: CoverState;
  /** Returns "pin" (unlocked), "decoy" (show the fake saved-recipes page) or null (not a PIN). */
  tryPin: (input: string) => Promise<"pin" | "decoy" | null>;
  enable: (pin: string, decoy?: string) => Promise<void>;
  disable: () => void;
};
const DisguiseCtx = createContext<Ctx | null>(null);

export function DisguiseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CoverState>("pending");

  useEffect(() => {
    const s = readSettings();
    let next: CoverState = "off";
    if (s) next = sessionStorage.getItem(SESSION_KEY) === "1" ? "unlocked" : "locked";
    queueMicrotask(() => setState(next));
  }, []);

  // Quick Exit shortcut: press Esc three times within 1.5 seconds, from anywhere.
  useEffect(() => {
    let presses: number[] = [];
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const now = Date.now();
      presses = [...presses.filter((t) => now - t < 1500), now];
      if (presses.length >= 3) quickExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tryPin = useCallback(async (input: string) => {
    const s = readSettings();
    const pin = input.trim();
    if (!s || !/^\d{4,8}$/.test(pin)) return null;
    const h = await sha256(`${s.salt}:${pin}`);
    if (h === s.pin) {
      sessionStorage.setItem(SESSION_KEY, "1");
      setState("unlocked");
      return "pin";
    }
    if (s.decoy && h === s.decoy) return "decoy";
    return null;
  }, []);

  const enable = useCallback(async (pin: string, decoy?: string) => {
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    const settings: Settings = { v: 1, salt, pin: await sha256(`${salt}:${pin}`) };
    if (decoy) settings.decoy = await sha256(`${salt}:${decoy}`);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    sessionStorage.setItem(SESSION_KEY, "1");
    setState("unlocked");
  }, []);

  const disable = useCallback(() => {
    localStorage.removeItem(SETTINGS_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    setState("off");
  }, []);

  const value = useMemo(() => ({ state, tryPin, enable, disable }), [state, tryPin, enable, disable]);
  return <DisguiseCtx.Provider value={value}>{children}</DisguiseCtx.Provider>;
}

export function useDisguise() {
  const ctx = useContext(DisguiseCtx);
  if (!ctx) throw new Error("useDisguise must be used inside DisguiseProvider");
  return ctx;
}

/**
 * Runs before the page paints: if disguise is on and this tab is not unlocked, hide Mela and show
 * the recipe-site title, so nothing about Mela appears even for a moment. Admin pages are exempt.
 */
export const DISGUISE_BOOT_SCRIPT = `try{if(localStorage.getItem("${SETTINGS_KEY}")&&sessionStorage.getItem("${SESSION_KEY}")!=="1"&&location.pathname.indexOf("/admin")!==0&&location.pathname.indexOf("/helpers")!==0){document.documentElement.setAttribute("data-cover","");document.title="Enat's Kitchen — Ethiopian home recipes"}}catch(e){}`;
