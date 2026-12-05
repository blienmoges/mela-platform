import Link from "next/link";
import { Languages } from "./icons";
import { LogoMark } from "./Logo";
import { LanguageToggle } from "@/lib/i18n";

const nav = [
  { href: "/", label: "Home", key: "home" },
  { href: "/support", label: "Find Support", key: "support" },
  { href: "/ai-navigator", label: "AI Navigator", key: "ai" },
  { href: "/report", label: "Report an Incident", key: "report" },
  { href: "/track", label: "Track Referral", key: "track" },
  { href: "/resources", label: "Resources", key: "resources" },
] as const;

export type NavKey = (typeof nav)[number]["key"] | "language";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Mela home">
      <LogoMark size={32} title="" />
      <span className="leading-tight">
        <span className="block text-[15px] font-semibold text-plum-900">
          <span translate="no">Mela <span className="font-normal">መላ</span></span>
        </span>
        <span className="block text-[11px] text-muted">Your safety. Your voice.</span>
      </span>
    </Link>
  );
}

export function SiteHeader({ active }: { active?: NavKey }) {
  return (
    <header className="sticky top-0 z-30 border-b border-lilac-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-6 text-[13px] md:flex">
          {nav.map((item) => {
            const isActive = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "border-b-2 border-plum-700 py-1 font-medium text-plum-800"
                    : "border-b-2 border-transparent py-1 text-muted hover:text-plum-800"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <Link
            href="/language"
            aria-label="Language & accessibility"
            className={`grid h-8 w-8 place-items-center rounded-lg border ${
              active === "language" ? "border-plum-700 bg-lilac-100 text-plum-800" : "border-lilac-200 text-ink hover:border-plum-600"
            }`}
          >
            <Languages width={14} height={14} />
          </Link>
        </div>
      </div>
    </header>
  );
}
