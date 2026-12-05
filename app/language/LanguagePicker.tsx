"use client";

import { useLanguage } from "@/lib/i18n";
import { ArrowRight, Chat, Check, Search } from "@/components/icons";

type Lang = {
  id: string;
  name: string;
  note: string;
  available: boolean;
};

const langs: Lang[] = [
  { id: "am", name: "አማርኛ (Amharic)", note: "Every page, the AI Navigator, and referral tracking", available: true },
  { id: "en", name: "English", note: "Every page, the AI Navigator, and referral tracking", available: true },
  { id: "om", name: "Afaan Oromoo", note: "Translation review planned", available: false },
  { id: "ti-so", name: "ትግርኛ (Tigrinya) & Af-Soomaali", note: "Translation review planned", available: false },
];

const preview = {
  am: {
    label: "Amharic (አማርኛ) Interface Preview",
    nav: "ድጋፍ ያግኙ · ሪፖርት ያድርጉ · መላን ይጠይቁ",
    title: "ድጋፍ ያግኙ። ቀጣዩን እርምጃ በራስዎ መንገድ ይውሰዱ።",
    body: "መላ በኢትዮጵያ ያሉ ሴቶችንና ልጃገረዶችን ከጤና፣ ከሕግ፣ ከሥነ-ልቦናና ከጥበቃ ተቋማት ጋር በሚስጥራዊ ሪፖርት፣ በብዙ ቋንቋ የAI መመሪያና በፈቃድ ላይ የተመሠረተ ሪፈራል ያገናኛል።",
    primary: "ድጋፍ ያግኙ (Find Support)",
    secondary: "መላን ይጠይቁ (Talk to Mela)",
    tiles: [
      ["የጤና አገልግሎት", "የሕክምና እና አንድ-ማዕከል አገልግሎቶች"],
      ["የሕግ ድጋፍ", "የመብት ምክርና የሕግ እርዳታ"],
      ["ደህንነት እና መጠለያ", "የጥበቃና የመጠለያ ሪፈራሎች"],
    ],
  },
  en: {
    label: "English Interface Preview",
    nav: "Find Support · Report · Ask Mela",
    title: "Find support. Take the next step, your way.",
    body: "Mela connects women and girls in Ethiopia with healthcare, legal, psychosocial, and protection institutions through confidential reporting, multilingual AI guidance, and consent-based referrals.",
    primary: "Find Support",
    secondary: "Talk to Mela",
    tiles: [
      ["Healthcare", "Medical care & One-Stop Centres"],
      ["Legal Aid", "Rights advice & legal aid"],
      ["Safety & Shelters", "Protection & shelter referrals"],
    ],
  },
} as const;

export function LanguagePicker() {
  const { lang: selected, setLang: setSelected } = useLanguage();
  const p = preview[selected];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.35fr]">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Choose Language</h1>
        <p className="mt-1 text-[13px] text-muted">
          Select your preferred language. Mela only marks languages as active once content has been reviewed.
        </p>
        <div role="radiogroup" aria-label="Interface language" className="mt-6 space-y-3">
          {langs.map((l) => {
            const isSel = l.id === selected;
            return (
              <button
                key={l.id}
                role="radio"
                aria-checked={isSel}
                disabled={!l.available}
                onClick={() => l.available && setSelected(l.id as "am" | "en")}
                className={`flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition ${
                  isSel
                    ? "border-plum-700 bg-lilac-200"
                    : l.available
                      ? "border-lilac-200 bg-white hover:border-plum-600"
                      : "cursor-not-allowed border-lilac-200 bg-white"
                }`}
              >
                <span>
                  <span className={`block font-semibold ${isSel ? "text-plum-900" : ""}`}>{l.name}</span>
                  <span className="block text-[12px] text-muted">{l.note}</span>
                </span>
                {isSel ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-plum-800 px-2.5 py-1 text-[11px] font-medium text-white">
                    <Check width={11} height={11} /> Selected
                  </span>
                ) : l.available ? (
                  <ArrowRight width={16} height={16} className="text-muted" />
                ) : (
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium text-amber-800">Coming soon</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <section translate="no" aria-label="Interface preview" className="self-start rounded-2xl border border-lilac-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-lilac-200 px-2.5 py-0.5 text-[11px] font-medium text-plum-800">{p.label}</span>
          <span className="text-[11px] text-muted">{p.nav}</span>
        </div>
        <h2 className="mt-6 text-xl font-bold leading-snug">{p.title}</h2>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">{p.body}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <span className="inline-flex items-center gap-2 rounded-lg bg-plum-800 px-4 py-2.5 text-[12px] font-medium text-white">
            <Search width={13} height={13} /> {p.primary}
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg bg-lilac-200 px-4 py-2.5 text-[12px] font-medium text-plum-800">
            <Chat width={13} height={13} /> {p.secondary}
          </span>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {p.tiles.map(([t, d]) => (
            <div key={t} className="rounded-lg border border-lilac-200 bg-lilac-50 p-3">
              <p className="text-[12px] font-semibold">{t}</p>
              <p className="mt-0.5 text-[11px] text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
