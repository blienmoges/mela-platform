import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";

export const metadata: Metadata = { title: "Accessibility — Mela" };

export default function AccessibilityPage() {
  return (
    <InfoPage
      eyebrow="Language & Accessibility"
      title="Support should be reachable for everyone."
      intro="Mela aims to be usable by people with different abilities, devices, languages, and levels of reading confidence. Here is what the platform does today and what is still in progress."
      sections={[
        {
          title: "Using Mela without a mouse",
          points: [
            "Every page can be used with a keyboard. A visible outline shows where you are.",
            "Forms use labels that screen readers announce, and important updates such as errors are read out automatically.",
            "Decorative images are hidden from screen readers so they do not add noise.",
          ],
        },
        {
          title: "Clear, low-pressure language",
          points: [
            "You do not need to know legal or medical terms. Options are described in plain words.",
            "You can skip any optional step, and a 'Prefer not to specify' choice is always available.",
            "Write, record, or attach media — use whichever way of sharing feels easiest.",
          ],
        },
        {
          title: "Languages",
          points: [
            "English is available across the platform.",
            "Amharic (አማርኛ) is being reviewed for public pages and AI guidance.",
            "Afaan Oromoo, Tigrinya, and Af-Soomaali are planned. Mela only marks a language as active after its content has been reviewed.",
          ],
        },
        {
          title: "Known limitations",
          points: [
            "Some pages have not yet been tested with every screen reader and mobile device.",
            "Voice recording depends on your browser's microphone support. You can always upload an existing audio file instead.",
          ],
        },
      ]}
      aside={
        <section className="rounded-2xl border border-lilac-300 bg-lilac-200 p-6">
          <h2 className="font-semibold text-plum-950">Something hard to use?</h2>
          <p className="mt-2 text-[12px] leading-relaxed text-plum-900/80">
            If any part of Mela is difficult to use, you can still reach support organizations directly through the Support Directory, or ask the AI Navigator for help finding the right service.
          </p>
        </section>
      }
    />
  );
}
