import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";
import { SimpleFooter } from "./SiteFooter";
import { CheckCircle } from "./icons";

export type InfoSection = { title: string; points: ReactNode[] };

export function InfoPage({ eyebrow, title, intro, sections, aside }: { eyebrow: string; title: string; intro: string; sections: InfoSection[]; aside: ReactNode }) {
  return (
    <>
      <SiteHeader active="resources" />
      <main className="flex-1 bg-lilac-50">
        <div className="mx-auto grid max-w-6xl items-start gap-8 px-6 py-12 lg:grid-cols-[1.7fr_1fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-plum-800">{eyebrow}</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">{title}</h1>
            <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">{intro}</p>
            <div className="mt-8 space-y-5">
              {sections.map((s) => (
                <section key={s.title} className="rounded-2xl border border-lilac-200 bg-white p-6">
                  <h2 className="text-lg font-semibold">{s.title}</h2>
                  <ul className="mt-3 space-y-2.5">
                    {s.points.map((p, i) => (
                      <li key={i} className="flex gap-2.5 text-[13px] leading-relaxed">
                        <CheckCircle width={16} height={16} className="mt-0.5 shrink-0 text-plum-700" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
          <aside className="space-y-4 lg:sticky lg:top-24">
            {aside}
            <section className="rounded-2xl border border-lilac-200 bg-white p-6">
              <h2 className="font-semibold">Related</h2>
              <ul className="mt-3 space-y-1.5 text-[12px] font-medium text-plum-800">
                <li><Link href="/safety" className="hover:underline">Urgent Safety Information →</Link></li>
                <li><Link href="/resources" className="hover:underline">Resources &amp; Digital Safety →</Link></li>
                <li><Link href="/language" className="hover:underline">Choose Language →</Link></li>
              </ul>
            </section>
          </aside>
        </div>
      </main>
      <SimpleFooter />
    </>
  );
}
