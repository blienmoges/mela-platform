import Link from "next/link";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { Alert, ArrowRight, Book, Shield, Target } from "@/components/icons";
import { PublishedResources } from "./PublishedResources";

export const metadata: Metadata = { title: "Resources, Rights & Digital Safety — Mela" };

const faqs = [
  {
    q: "Do I have to report an incident to get help?",
    a: "No. You can browse the Support Directory or use Request Assistance Without Reporting to connect with healthcare, counselling, or legal aid without writing incident details.",
  },
  {
    q: "Who sees my information?",
    a: "Only the specific institution you select on the Informed Consent step. Mela never notifies police, family, or other agencies unless you explicitly authorize it.",
  },
  {
    q: "Will Mela send me SMS or email alerts?",
    a: "No. To protect your privacy on shared phones, Mela never sends unsolicited SMS or email messages. You check updates privately using your one-time referral token.",
  },
  {
    q: "Can I cancel a referral later?",
    a: "Yes. Open Track Referral with your token and choose Withdraw Request to stop any pending transmission from Mela.",
  },
];

export default function ResourcesPage() {
  return (
    <>
      <SiteHeader active="resources" />
      <main className="flex-1 bg-lilac-50">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Resources, Rights &amp; Digital Safety</h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                Practical guidance to help you browse safely, understand your rights when seeking medical or
                legal care, and choose the support pathway that feels right for you.
              </p>
            </div>
            <aside className="rounded-2xl border border-red-200 bg-red-50 p-5">
              <p className="flex items-center gap-2 font-semibold text-red-800">
                <Alert width={16} height={16} /> Need immediate safety help?
              </p>
              <p className="mt-2 text-[13px] text-red-900/80">
                If you are in immediate danger, view urgent safety guidance and emergency contact options.
              </p>
              <Link href="/safety" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-[13px] font-medium text-white hover:bg-red-800">
                Open Urgent Safety Info <ArrowRight width={14} height={14} />
              </Link>
            </aside>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <section className="flex flex-col rounded-2xl border border-lilac-200 bg-white p-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-lilac-200 text-plum-800"><Shield width={16} height={16} /></span>
              <h2 className="mt-4 font-semibold">Digital Safety Tips</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Use private or incognito browsing when accessing Mela on a shared device. Clear browser history
                after a session if needed, and store your referral token only where others cannot see it.
              </p>
              <p className="mt-auto rounded-lg bg-lilac-100 p-3 text-[12px] text-plum-900">
                Quick Exit leaves Mela immediately, but does not erase your browser history automatically.
              </p>
            </section>
            <section className="flex flex-col rounded-2xl border border-lilac-200 bg-white p-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-lilac-200 text-plum-800"><Book width={16} height={16} /></span>
              <h2 className="mt-4 font-semibold">Your Rights &amp; Care</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                You do not need an identity document or a police report to seek initial medical care or
                psychosocial support at a One-Stop Centre. You decide what to share and can pause or withdraw
                at any time.
              </p>
              <Link href="/support" className="mt-auto inline-flex items-center gap-1 pt-4 text-[12px] font-medium text-plum-800 hover:underline">
                Request Assistance Without Reporting <ArrowRight width={12} height={12} />
              </Link>
            </section>
            <section className="flex flex-col rounded-2xl border border-lilac-200 bg-white p-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-lilac-200 text-plum-800"><Target width={16} height={16} /></span>
              <h2 className="mt-4 font-semibold">Support Pathways</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Browse verified medical, legal, and shelter services directory, talk privately with the AI
                Navigator, or track an existing referral using your private one-time token.
              </p>
              <div className="mt-auto flex gap-5 pt-4 text-[12px] font-medium text-plum-800">
                <Link href="/support" className="inline-flex items-center gap-1 hover:underline">Support Directory <ArrowRight width={12} height={12} /></Link>
                <Link href="/track" className="inline-flex items-center gap-1 hover:underline">Track Referral <ArrowRight width={12} height={12} /></Link>
              </div>
            </section>
          </div>

          <PublishedResources />

          <section className="mt-8 rounded-2xl border border-lilac-200 bg-white p-7">
            <h2 className="text-xl font-bold">Common Questions About Privacy &amp; Consent</h2>
            <p className="mt-1 text-[13px] text-muted">Clear answers on how Mela handles your information.</p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {faqs.map((f) => (
                <div key={f.q} className="rounded-xl border border-lilac-200 bg-lilac-50 p-5">
                  <h3 className="text-[14px] font-semibold">{f.q}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <SimpleFooter links={[["Support Directory", "/support"], ["Urgent Safety", "/safety"], ["Track Referral", "/track"]]} />
    </>
  );
}
