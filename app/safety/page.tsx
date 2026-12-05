import Link from "next/link";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { Alert, Heart, Home, Users } from "@/components/icons";
import { DisguiseSettings } from "./DisguiseSettings";

export const metadata: Metadata = { title: "Urgent Safety Information — Mela" };

const guidance = [
  { icon: Home, title: "Seek a safer physical space", text: "Move to a safer room or nearby trusted neighbor's home if it is safe to do so." },
  { icon: Heart, title: "Urgent healthcare", text: "For urgent medical care, visit the nearest public hospital or Integrated One-Stop Centre." },
  { icon: Users, title: "Contact a trusted person", text: "Reach out to a trusted friend, family member, or community support person when safe." },
];

export default function SafetyPage() {
  return (
    <>
      <SiteHeader active="resources" />
      <main className="flex-1 bg-lilac-50">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <div role="alert" className="flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-5">
            <Alert width={18} height={18} className="mt-0.5 shrink-0 text-red-700" />
            <div>
              <p className="font-semibold text-red-800">Not an emergency response service</p>
              <p className="mt-1 text-[13px] text-red-900/80">
                This Mela prototype is not monitored 24/7 and cannot dispatch emergency help. If you are in
                immediate danger, move to a safe location when possible and contact qualified local emergency
                services.
              </p>
            </div>
          </div>

          <div className="mt-6 grid items-start gap-6 md:grid-cols-[1.3fr_1fr]">
            <section className="rounded-2xl border border-lilac-200 bg-white p-7">
              <h1 className="text-2xl font-bold tracking-tight">Immediate Safety Guidance</h1>
              <ul className="mt-5 space-y-4">
                {guidance.map(({ icon: Icon, title, text }) => (
                  <li key={title} className="flex gap-3">
                    <Icon width={16} height={16} className="mt-0.5 shrink-0 text-plum-800" />
                    <span>
                      <span className="block text-[13px] font-semibold">{title}</span>
                      <span className="block text-[13px] text-muted">{text}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3 border-t border-lilac-100 pt-5">
                <Link href="/support" className="rounded-lg bg-plum-800 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-plum-900">
                  Browse Support Directory
                </Link>
                <Link href="/" className="rounded-lg border border-lilac-200 px-5 py-2.5 text-[13px] font-medium hover:border-plum-600">
                  Return Home
                </Link>
              </div>
            </section>

            <div className="space-y-6">
              <section className="rounded-2xl border border-lilac-200 bg-white p-7">
                <h2 className="text-lg font-semibold">Shared Device &amp; Quick Exit</h2>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">
                  The red <strong className="text-ink">Quick Exit</strong> button, or pressing Esc three times, opens a news site in place of Mela, so the Back button does not return here.
                </p>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">
                  It <strong className="text-ink">cannot</strong> erase your browser history or protect against
                  spyware or device monitoring. Consider using private browsing mode when safe.
                </p>
              </section>
              <DisguiseSettings />
            </div>
          </div>
        </div>
      </main>
      <SimpleFooter />
    </>
  );
}
