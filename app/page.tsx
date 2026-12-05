import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { FullFooter } from "@/components/SiteFooter";
import { HeroIllustration } from "@/components/HeroIllustration";
import {
  Alert, ArrowRight, Book, Brain, Briefcase, Chat, Edit, Heart, Home as HomeIcon, Key,
  Phone, Scale, Search, Shield, Sparkle, Target, Users,
} from "@/components/icons";

const smallPathways = [
  { icon: Chat, title: "Ask Mela", text: "Multilingual guidance on options and rights.", cta: "Start chat", href: "/ai-navigator" },
  { icon: Users, title: "Request Assistance", text: "Ask for care without filing an incident report.", cta: "Request help", href: "/support" },
  { icon: Key, title: "Track Referral", text: "Check referral status using your private token.", cta: "Enter token", href: "/track" },
  { icon: Book, title: "Understand Your Rights", text: "Clear guides on healthcare, legal aid, and safety.", cta: "Read guides", href: "/resources" },
];

const categories = [
  { icon: Heart, title: "Healthcare", text: "Medical care & One-Stop Centres" },
  { icon: Scale, title: "Legal & Justice", text: "Rights advice & legal aid" },
  { icon: Brain, title: "Psychosocial Support", text: "Counselling & mental health" },
  { icon: HomeIcon, title: "Safety & Shelters", text: "Protection & shelter referrals" },
  { icon: Briefcase, title: "Economic Empowerment", text: "Livelihood & skills support" },
  { icon: Phone, title: "Remote Assistance", text: "Verified remote support lines" },
];

const steps = [
  { title: "Explore your options", text: "Browse resources or ask Mela AI in English or Amharic." },
  { title: "Choose the support you need", text: "Select healthcare, legal aid, counselling, or protection." },
  { title: "Decide what information to share", text: "Review and explicitly authorize each receiving institution." },
  { title: "Follow up privately", text: "Track referral progress with a private access token." },
];

const ecosystem = [
  { tag: "Legal Aid", name: "Ethiopian Women Lawyers Association (EWLA)", href: "/support/ewla" },
  { tag: "One-Stop Healthcare", name: "Menelik II & Gandhi Memorial Hospitals", href: "/support/menelik-ii" },
  { tag: "Shelters & Recovery", name: "ENWS, AWSAD & Regional Associations", href: "/support/enws" },
  { tag: "Specialized & Rights", name: "UNHCR Ethiopia & NEWA", href: "/support/unhcr-newa" },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader active="home" />

      <div className="border-b border-lilac-200 bg-lilac-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-2 text-[12px]">
          <p className="text-muted">
            <strong className="font-semibold text-plum-900">Pilot:</strong> Referrals are encrypted end-to-end and
            only the institution you choose can open them. Partner institutions are being onboarded.
          </p>
          <Link href="/safety" className="flex items-center gap-1 font-medium text-red-700 hover:underline">
            <Alert width={13} height={13} /> Urgent Safety Information
          </Link>
        </div>
      </div>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-lilac-50">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-[1.25fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-lilac-300 bg-white px-3 py-1 text-[11px] text-plum-800">
                <Shield width={12} height={12} /> Confidential • No account required • Survivor-controlled
              </span>
              <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-ink md:text-5xl">
                Find support. Take the
                <br className="hidden md:block" /> next step, your way.
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted">
                Mela bridges the gap between women and girls in Ethiopia and existing healthcare, legal,
                psychosocial, and protection institutions — through confidential reporting, multilingual
                AI guidance, and consent-based referrals.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/support" className="inline-flex items-center gap-2 rounded-lg bg-plum-800 px-5 py-3 text-sm font-medium text-white hover:bg-plum-900">
                  <Search /> Find Support
                </Link>
                <Link href="/report" className="inline-flex items-center gap-2 rounded-lg border border-plum-700 bg-white px-5 py-3 text-sm font-medium text-plum-800 hover:bg-lilac-100">
                  <Edit /> Report an Incident
                </Link>
                <Link href="/ai-navigator" className="inline-flex items-center gap-2 rounded-lg bg-lilac-200 px-5 py-3 text-sm font-medium text-plum-800 hover:bg-lilac-300">
                  <Sparkle /> Ask Mela AI
                </Link>
              </div>
              <p className="mt-5 max-w-xl text-[12px] text-muted">
                You can access support without making a police report. Quick Exit clears temporary
                state, though it cannot erase browser history.
              </p>
            </div>
            <div className="mx-auto aspect-[32/26] w-full max-w-md rounded-3xl bg-white p-3 shadow-[0_10px_40px_-15px_rgba(59,22,96,0.25)]">
              <HeroIllustration />
            </div>
          </div>
        </section>

        {/* Pathways */}
        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">Pathways built around your choice</h2>
              <p className="mt-1 text-sm text-muted">Start by exploring services, asking a question, or sharing only what you choose.</p>
            </div>
            <Link href="/support" className="flex items-center gap-1 text-[13px] font-medium text-plum-800 hover:underline">
              Request assistance without reporting <ArrowRight width={14} height={14} />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <Link href="/support" className="group rounded-2xl bg-plum-800 p-7 text-white transition hover:bg-plum-900">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/15"><Target width={20} height={20} /></span>
              <h3 className="mt-6 text-xl font-semibold">Find Support</h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-white/80">
                Search Ethiopian healthcare, legal aid, psychosocial counselling, and protection
                organizations by region and language.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 text-[13px] font-medium">
                Explore Support Directory <ArrowRight width={14} height={14} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
            <Link href="/report" className="group rounded-2xl border border-lilac-300 bg-lilac-200 p-7 transition hover:bg-lilac-300">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-white text-plum-800"><Edit width={20} height={20} /></span>
              <h3 className="mt-6 text-xl font-semibold text-plum-950">Report an Incident</h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-plum-900/80">
                Use Quick Report (text, voice, photo, or video) or Guided Report — and authorize exactly
                which institution receives it.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-plum-800">
                Choose Reporting Method <ArrowRight width={14} height={14} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {smallPathways.map(({ icon: Icon, title, text, cta, href }) => (
              <Link key={title} href={href} className="group rounded-2xl border border-lilac-200 bg-lilac-50 p-5 transition hover:border-plum-600">
                <Icon width={18} height={18} className="text-plum-800" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-[13px] text-muted">{text}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-[12px] font-medium text-plum-800">
                  {cta} <ArrowRight width={12} height={12} className="transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Categories + How it works */}
        <section className="bg-lilac-50">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-[1.6fr_1fr]">
            <div>
              <h2 className="text-2xl font-bold">Support categories</h2>
              <p className="mt-1 text-sm text-muted">Explore services across medical, legal, emotional, and economic recovery.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {categories.map(({ icon: Icon, title, text }) => (
                  <Link key={title} href="/support" className="flex items-start gap-3 rounded-xl border border-lilac-200 bg-white p-4 transition hover:border-plum-600">
                    <Icon width={16} height={16} className="mt-0.5 shrink-0 text-plum-800" />
                    <span>
                      <span className="block text-[13px] font-semibold">{title}</span>
                      <span className="block text-[12px] text-muted">{text}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
            <div className="self-start rounded-2xl border border-lilac-200 bg-white p-6">
              <h3 className="text-lg font-semibold">How Mela works</h3>
              <ol className="mt-5 space-y-5">
                {steps.map((s, i) => (
                  <li key={s.title} className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lilac-200 text-[11px] font-semibold text-plum-800">{i + 1}</span>
                    <span>
                      <span className="block text-[13px] font-semibold">{s.title}</span>
                      <span className="block text-[12px] text-muted">{s.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Ecosystem */}
        <section className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-2xl font-bold">Navigating Ethiopia&apos;s support ecosystem</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted">
            Mela&apos;s directory documents publicly recognized Ethiopian support institutions and their mandates.
            Listing an organization does not imply a confirmed technical integration or formal partnership.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ecosystem.map((e) => (
              <Link key={e.name} href={e.href} className="rounded-xl border border-lilac-200 bg-lilac-50 p-5 transition hover:border-plum-600">
                <span className="text-[11px] text-muted">{e.tag}</span>
                <p className="mt-1 font-semibold leading-snug">{e.name}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <FullFooter />
    </>
  );
}
