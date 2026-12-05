import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { ArrowLeft, CheckCircle, Shield } from "@/components/icons";
import { getInstitution, institutions } from "@/lib/institutions";

export function generateStaticParams() {
  return institutions.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/support/[slug]">) {
  const { slug } = await params;
  const inst = getInstitution(slug);
  return { title: inst ? `${inst.name} — Mela` : "Institution — Mela" };
}

export default async function InstitutionPage({ params }: PageProps<"/support/[slug]">) {
  const { slug } = await params;
  const inst = getInstitution(slug);
  if (!inst) notFound();
  const related = inst.related.map(getInstitution).filter((r) => r !== undefined);

  return (
    <>
      <SiteHeader active="support" />
      <main className="flex-1 bg-lilac-50">
        <div className="mx-auto max-w-5xl px-6 py-8">
          <Link href="/support" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-plum-800">
            <ArrowLeft width={13} height={13} /> Back to Support Directory
          </Link>

          <section className="mt-5 rounded-2xl border border-lilac-200 bg-white p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-lilac-200 px-2.5 py-0.5 text-[11px] font-medium text-plum-800">{inst.category}</span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] text-amber-800">
                  Verified directory listing • Secure referral through Mela
                </span>
              </div>
              {inst.sources?.length ? (
                <div className="text-right text-[11px] text-muted">
                  <span className="block">Public sources:</span>
                  {inst.sources.map((source) => (
                    <a key={source.href} href={source.href} target="_blank" rel="noopener noreferrer" className="ml-2 text-plum-800 underline">
                      {source.label}
                    </a>
                  ))}
                </div>
              ) : (
                <span className="text-[11px] text-muted">Source: Public organizational mandate</span>
              )}
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight md:text-3xl">{inst.name}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
              {inst.description ?? `${inst.orgTypeDetail} ${inst.summary}`}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/support/${inst.slug}/request`} className="inline-flex items-center gap-2 rounded-lg bg-plum-800 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-plum-900">
                <Shield width={14} height={14} /> Request Assistance
              </Link>
              <Link href="/support" className="rounded-lg px-5 py-2.5 text-[13px] font-medium text-plum-800 hover:bg-lilac-100">
                Explore Related Services
              </Link>
            </div>
          </section>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
            <section className="rounded-2xl border border-lilac-200 bg-white p-7">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Organization type &amp; role</p>
              <h2 className="mt-1 text-lg font-semibold">{inst.orgType}</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{inst.orgTypeDetail}</p>

              <h2 className="mt-7 text-lg font-semibold">Documented Services Offered</h2>
              <ul className="mt-3 space-y-2.5">
                {inst.services.map((s) => (
                  <li key={s} className="flex gap-2.5 text-[13px]">
                    <CheckCircle width={16} height={16} className="mt-0.5 shrink-0 text-plum-700" /> {s}
                  </li>
                ))}
              </ul>

              <h2 className="mt-7 text-lg font-semibold">Referral Process</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{inst.referral}</p>
            </section>

            <aside className="self-start rounded-2xl border border-lilac-200 bg-white p-6">
              <h2 className="font-semibold">Contact, Access &amp; Verification</h2>
              <dl className="mt-4 divide-y divide-lilac-100">
                {inst.contact.map((c) => (
                  <div key={c.label} className="flex justify-between gap-4 py-2.5 text-[12px]">
                    <dt className="text-muted">{c.label}</dt>
                    <dd className="text-right font-medium">{c.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </div>

          <section className="mt-8">
            <h2 className="font-semibold">Related Support Institutions</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              {related.map((r) => (
                <Link key={r.slug} href={`/support/${r.slug}`} className="rounded-xl border border-lilac-200 bg-white p-4 transition hover:border-plum-600">
                  <span className="text-[11px] text-muted">{r.category}</span>
                  <p className="mt-1 font-semibold leading-snug">{r.shortName ?? r.name}</p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>
      <SimpleFooter />
    </>
  );
}
