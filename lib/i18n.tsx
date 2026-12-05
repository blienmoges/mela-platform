"use client";

/**
 * Site-wide Amharic.
 *
 * Every English string in the app has a reviewed Amharic translation in lib/i18n/am.json
 * (extracted from the source with scripts/i18n-extract.cjs). When Amharic is selected, a
 * translator swaps rendered text and accessible labels in place and keeps doing so as React
 * re-renders, so pages, dialogs, live tracking updates and backend messages all switch
 * together, and switching back restores the original English exactly.
 *
 * The choice is kept in localStorage on this device only ("mela-lang"); nothing is sent anywhere.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Lang = "en" | "am";
const STORAGE_KEY = "mela-lang";
const ATTRS = ["placeholder", "aria-label", "title", "alt"] as const;
/** Never translated at all. */
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT"]);
/** Their text is user-entered or code: labels and placeholders on them are still translated. */
const TEXT_SKIP_TAGS = new Set(["TEXTAREA", "CODE", "PRE"]);

type Dict = Record<string, string>;
type Pattern = { re: RegExp; out: string };

/* ---------------- lookup ---------------- */

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const decode = (s: string) => s.replace(/&ldquo;/g, "“").replace(/&rdquo;/g, "”").replace(/&apos;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');

function compile(raw: Dict): { dict: Map<string, string>; patterns: Pattern[] } {
  const dict = new Map<string, string>();
  const patterns: Pattern[] = [];
  for (const [en, am] of Object.entries(raw)) {
    if (!am) continue;
    const key = norm(decode(en));
    if (/\{\d+\}/.test(key)) {
      const src = key
        .split(/(\{\d+\})/)
        .map((part) => (/^\{\d+\}$/.test(part) ? `(?<g${part.slice(1, -1)}>.+?)` : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
        .join("");
      patterns.push({ re: new RegExp(`^${src}$`), out: norm(decode(am)) });
    } else {
      dict.set(key, norm(decode(am)));
    }
  }
  // Most specific patterns first.
  patterns.sort((a, b) => b.re.source.length - a.re.source.length);
  return { dict, patterns };
}

function makeLookup(dict: Map<string, string>, patterns: Pattern[]) {
  const lookup = (s: string, depth = 0): string | null => {
    const key = norm(s);
    if (!key || !/[A-Za-z]/.test(key)) return null;
    const hit = dict.get(key);
    if (hit !== undefined) return hit;
    if (depth > 2) return null;
    for (const p of patterns) {
      const m = p.re.exec(key);
      if (!m) continue;
      return p.out.replace(/\{(\d+)\}/g, (_, i) => {
        const v = m.groups?.[`g${i}`] ?? "";
        // English inflections passed into templates ("item{1}" -> "s", "{2} not shown" -> "are") have no Amharic equivalent.
        if (/^(s|es|is|are|was|were|has|have)$/.test(v.trim())) return "";
        return lookup(v, depth + 1) ?? v;
      });
    }
    // Several known sentences joined in code, e.g. `${detail} ${summary}`.
    const parts = key.split(/(?<=[.!?])\s+(?=[A-Z])/);
    if (parts.length > 1) {
      const t = parts.map((p) => lookup(p, depth + 1));
      if (t.every((x) => x !== null)) return t.join(" ");
    }
    // Lists joined in code: "Healthcare, Counselling", "Addis Ababa • Hospital".
    for (const sep of [" • ", ", ", " / "]) {
      if (!key.includes(sep)) continue;
      const t = key.split(sep).map((p) => lookup(p, depth + 1) ?? (/[A-Za-z]{3}/.test(p) && !/^[A-Z0-9-]+$/.test(p) ? null : p));
      if (t.every((x) => x !== null)) return t.join(sep === ", " ? "፣ " : sep);
    }
    // Text joined from several JSX expressions, e.g. "Status: Sent securely".
    const colon = key.match(/^([^:]{2,40}):\s+(.+)$/);
    if (colon) {
      const a = dict.get(`${colon[1]}:`) ?? dict.get(colon[1]);
      const b = lookup(colon[2], depth + 1);
      if (a && b) return `${a.replace(/:$/, "")}: ${b}`;
    }
    return null;
  };
  return (s: string) => {
    const t = lookup(s);
    if (t === null) return null;
    const lead = s.match(/^\s*/)![0];
    const trail = s.match(/\s*$/)![0];
    return lead + t + trail;
  };
}

/* ---------------- DOM translator ---------------- */

function createTranslator(translate: (s: string) => string | null) {
  const textOrig = new WeakMap<Text, string>();
  const textSet = new WeakMap<Text, string>();
  const attrOrig = new WeakMap<Element, Map<string, string>>();
  const touchedText = new Set<Text>();
  const touchedEls = new Set<Element>();

  const skipped = (el: Element | null, forText = false): boolean => {
    for (let e = el; e; e = e.parentElement) {
      if (forText && TEXT_SKIP_TAGS.has(e.tagName)) return true;
      if (SKIP_TAGS.has(e.tagName) || e.getAttribute("translate") === "no" || e.hasAttribute("data-no-translate")) return true;
      if ((e as HTMLElement).isContentEditable) return true;
    }
    return false;
  };

  const doText = (node: Text) => {
    const cur = node.nodeValue ?? "";
    if (textSet.get(node) === cur) return; // our own write
    if (skipped(node.parentElement, true)) return;
    const t = translate(cur);
    if (t === null || t === cur) {
      textOrig.delete(node);
      textSet.delete(node);
      return;
    }
    textOrig.set(node, cur);
    textSet.set(node, t);
    touchedText.add(node);
    node.nodeValue = t;
  };

  const doAttrs = (el: Element) => {
    if (skipped(el)) return;
    for (const a of ATTRS) {
      const cur = el.getAttribute(a);
      if (cur === null) continue;
      const map = attrOrig.get(el);
      const prev = map?.get(`set:${a}`);
      if (prev === cur) continue;
      const t = translate(cur);
      if (t === null || t === cur) continue;
      const m = map ?? new Map<string, string>();
      m.set(a, cur);
      m.set(`set:${a}`, t);
      attrOrig.set(el, m);
      touchedEls.add(el);
      el.setAttribute(a, t);
    }
  };

  const walk = (root: Node) => {
    if (root.nodeType === Node.TEXT_NODE) return doText(root as Text);
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    if (root.nodeType === Node.ELEMENT_NODE) {
      if (skipped(root as Element)) return;
      doAttrs(root as Element);
    }
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) =>
        n.nodeType === Node.ELEMENT_NODE && (SKIP_TAGS.has((n as Element).tagName) || (n as Element).getAttribute("translate") === "no")
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    });
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (n.nodeType === Node.TEXT_NODE) doText(n as Text);
      else doAttrs(n as Element);
    }
  };

  const observer = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "characterData") doText(m.target as Text);
      else if (m.type === "attributes") doAttrs(m.target as Element);
      else m.addedNodes.forEach(walk);
    }
  });

  return {
    start() {
      walk(document.documentElement);
      observer.observe(document.documentElement, {
        subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS],
      });
    },
    stop() {
      observer.disconnect();
      for (const n of touchedText) {
        const o = textOrig.get(n);
        if (o !== undefined && n.nodeValue === textSet.get(n)) n.nodeValue = o;
      }
      for (const el of touchedEls) {
        const m = attrOrig.get(el);
        if (!m) continue;
        for (const a of ATTRS) if (m.has(a) && el.getAttribute(a) === m.get(`set:${a}`)) el.setAttribute(a, m.get(a)!);
      }
      touchedText.clear();
      touchedEls.clear();
    },
  };
}

/* ---------------- React ---------------- */

type Ctx = { lang: Lang; setLang: (l: Lang) => void; ready: boolean };
const LangCtx = createContext<Ctx>({ lang: "en", setLang: () => {}, ready: true });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [ready, setReady] = useState(true);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "am") setLangState("am");
      else document.documentElement.removeAttribute("data-i18n-pending");
    } catch {
      document.documentElement.removeAttribute("data-i18n-pending");
    }
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {}
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    if (lang !== "am") {
      html.removeAttribute("data-i18n-pending");
      return;
    }
    let translator: ReturnType<typeof createTranslator> | null = null;
    let cancelled = false;
    setReady(false);
    import("./i18n/am.json").then((mod) => {
      if (cancelled) return;
      const { dict, patterns } = compile(mod.default as Dict);
      translator = createTranslator(makeLookup(dict, patterns));
      translator.start();
      html.removeAttribute("data-i18n-pending");
      setReady(true);
    });
    return () => {
      cancelled = true;
      translator?.stop();
    };
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, ready }), [lang, setLang, ready]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export const useLanguage = () => useContext(LangCtx);

/** Runs before React hydrates: hides the page briefly if Amharic was chosen, so English never flashes. */
export const LANG_BOOT_SCRIPT = `try{if(localStorage.getItem("${STORAGE_KEY}")==="am"){var h=document.documentElement;h.lang="am";h.setAttribute("data-i18n-pending","");setTimeout(function(){h.removeAttribute("data-i18n-pending")},2500)}}catch(e){}`;

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLanguage();
  const btn = (l: Lang, label: string, aria: string) => (
    <button
      type="button"
      onClick={() => setLang(l)}
      aria-pressed={lang === l}
      aria-label={aria}
      className={`rounded-md px-2 py-1 text-[12px] font-medium transition ${lang === l ? "bg-plum-800 text-white" : "text-plum-800 hover:bg-lilac-200"}`}
    >
      {label}
    </button>
  );
  return (
    <div translate="no" role="group" aria-label="Language / ቋንቋ" className={`inline-flex items-center gap-0.5 rounded-lg border border-lilac-200 bg-white p-0.5 ${className}`}>
      {btn("en", "EN", "English")}
      {btn("am", "አማ", "አማርኛ (Amharic)")}
    </div>
  );
}
