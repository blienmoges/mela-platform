import Link from "next/link";

const defaultLinks: [string, string][] = [
  ["Urgent Safety", "/safety"],
  ["Privacy & Confidentiality", "/privacy"],
  ["Accessibility", "/accessibility"],
];

export function SimpleFooter({
  links = defaultLinks,
  tagline = "Your safety. Your voice. Your choice.",
}: { links?: [string, string][]; tagline?: string }) {
  return (
    <footer className="mt-auto border-t border-lilac-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6 text-[12px] text-muted">
        <p>Mela (መላ) — {tagline}</p>
        <nav aria-label="Footer" className="flex gap-6">
          {links.map(([label, href]) => (
            <Link key={label} href={href} className="hover:text-plum-800">{label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

const columns = [
  {
    title: "Support",
    links: [
      ["Find Support", "/support"],
      ["Reporting", "/report"],
      ["Referral Tracking", "/track"],
      ["AI Navigator", "/ai-navigator"],
    ],
  },
  {
    title: "Safety & Privacy",
    links: [
      ["Urgent Safety Information", "/safety"],
      ["Privacy & Confidentiality", "/privacy"],
      ["Digital Safety", "/resources"],
      ["Accessibility", "/accessibility"],
    ],
  },
  {
    title: "Platform",
    links: [
      ["About Mela", "/resources"],
      ["Resources", "/resources"],
      ["Language (EN / አማ)", "/language"],
      ["For helpers & institutions", "/helpers"],
      ["Verify evidence (courts & lawyers)", "/verify"],
      ["Join as a partner", "/partners"],
    ],
  },
];

export function FullFooter() {
  return (
    <footer className="mt-auto border-t border-lilac-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <p className="font-semibold text-plum-900">Mela (መላ)</p>
          <p className="mt-2 max-w-xs text-[12px] leading-relaxed text-muted">
            Your safety. Your voice. Your choice. A survivor-centered GBV reporting and support
            navigation platform for Ethiopia.
          </p>
          <p className="mt-4 text-[11px] text-muted">
            BRIGHT ✦ ENAT Women&apos;s Tech Innovation Hackathon 2026 • Track 01.
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-[13px] font-semibold text-ink">{col.title}</p>
            <ul className="mt-3 space-y-2 text-[12px] text-muted">
              {col.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="hover:text-plum-800">{label}</Link>
                </li>
              ))}
            </ul>
            {col.title === "Platform" && (
              <p className="mt-4 text-[11px] text-muted">
                Mela is not an emergency dispatch service.
              </p>
            )}
          </div>
        ))}
      </div>
    </footer>
  );
}
