import Link from "next/link";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { ArrowRight, Camera, Doc, Mic, Video } from "@/components/icons";

export const metadata: Metadata = { title: "Report an Incident — Mela" };

const formats = [
  { icon: Doc, title: "Write a Report", text: "Share in your own words at your own pace." },
  { icon: Mic, title: "Voice Report", text: "Record audio or upload an existing voice file." },
  { icon: Camera, title: "Photo Report", text: "Attach photographs or screenshots safely." },
  { icon: Video, title: "Video Report", text: "Attach relevant video files with preview control." },
];

export default function ReportPage() {
  return (
    <>
      <SiteHeader active="report" />
      <main className="flex-1 bg-lilac-50">
        <div className="mx-auto max-w-5xl px-6 py-12">
          <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight">Share information only if you choose.</h1>
          <p className="mt-3 max-w-2xl text-[14px] text-muted">
            Choose the reporting method that feels safest and easiest for you, or request assistance without
            reporting an incident. Submitting a report never contacts the police automatically.
          </p>

          <section className="mt-8 rounded-2xl border border-lilac-200 bg-white p-6 md:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Option A • Flexible reporting</p>
                <h2 className="mt-1 text-xl font-semibold">Quick Report (Combine text, voice, photo, or video)</h2>
                <p className="mt-1 text-[12px] text-muted">No prior classification required. Combine any of these formats in one workspace.</p>
              </div>
              <Link href="/report/quick" className="inline-flex items-center gap-2 rounded-md bg-plum-800 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-plum-900">
                Open Quick Report <ArrowRight width={14} height={14} />
              </Link>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {formats.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl border border-lilac-200 bg-lilac-50 p-4">
                  <Icon width={16} height={16} className="text-plum-800" />
                  <p className="mt-3 font-semibold">{title}</p>
                  <p className="mt-1 text-[12px] text-muted">{text}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <section className="rounded-2xl border border-lilac-200 bg-white p-6">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Option B • Step-by-step</p>
              <h2 className="mt-1 text-xl font-semibold">Guided Report</h2>
              <p className="mt-1 text-[12px] text-muted">
                Prefer structured prompts? Walk through optional questions to identify support needs and select a receiving institution.
              </p>
              <Link href="/report/guided" className="mt-5 inline-flex items-center gap-2 rounded-md border border-plum-600 bg-lilac-200 px-4 py-2 text-[13px] font-medium text-plum-900 hover:bg-lilac-300">
                Start Guided Report <ArrowRight width={14} height={14} />
              </Link>
            </section>
            <section className="rounded-2xl border border-lilac-200 bg-white p-6">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Independent support</p>
              <h2 className="mt-1 text-xl font-semibold">Request Assistance Without Reporting</h2>
              <p className="mt-1 text-[12px] text-muted">
                Access healthcare, counselling, or legal aid directly without classifying an incident or attaching any report.
              </p>
              <Link href="/support" className="mt-5 inline-flex items-center gap-2 rounded-md border border-lilac-300 bg-white px-4 py-2 text-[13px] font-medium text-plum-900 hover:border-plum-600">
                Request Assistance <ArrowRight width={14} height={14} />
              </Link>
            </section>
          </div>
        </div>
      </main>
      <SimpleFooter />
    </>
  );
}
