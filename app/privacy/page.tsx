import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";

export const metadata: Metadata = { title: "Privacy & Confidentiality — Mela" };

export default function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Privacy & Confidentiality"
      title="You decide what is shared, and with whom."
      intro="Mela is built so you can explore support, ask questions, and request help without giving your identity. This page explains what happens to the information you choose to enter."
      sections={[
        {
          title: "No account, no identity",
          points: [
            "You never need an account, name, ID number, exact address, or the identity of the person who harmed you.",
            "Every field in reporting and assistance requests is optional, except choosing which institution receives your request.",
            "Instead of an account, you receive a private access code to follow your request.",
          ],
        },
        {
          title: "Consent for every institution",
          points: [
            "Nothing is shared until you review it and tick the Informed Consent box for one specific institution.",
            "Each additional institution needs its own, separate consent. Mela never links separate requests together.",
            "You can exclude any attachment before consenting, and later see exactly what you authorized.",
            "Mela never notifies police, family, or other agencies automatically.",
          ],
        },
        {
          title: "Your private access code",
          points: [
            "Your code is never placed in the web address, so it does not appear in your browser history.",
            "Mela does not save, email, or text your code. Keep it somewhere others cannot see.",
            "Repeated wrong codes pause access for a short time, and error messages never reveal whether a request exists.",
            "You can withdraw a request at any time with your code. Withdrawal cannot erase records an institution has already received.",
          ],
        },
        {
          title: "Media and the AI Navigator",
          points: [
            "Mela never turns on your microphone or camera by itself. Recording starts only when you press Record.",
            "Photo and video previews stay hidden until you choose to show them.",
            "The AI Navigator answers from reviewed public information. It cannot see your reports, attachments, or access codes.",
          ],
        },
      ]}
      aside={
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-6">
          <h2 className="font-semibold text-amber-900">How Mela protects your information</h2>
          <p className="mt-2 text-[12px] leading-relaxed text-amber-900/80">
            Your report is encrypted with a key only your private token can unlock; Mela stores no copy of the token. Each referral is sealed so only the institution you chose can open it, and withdrawing destroys Mela&apos;s copy. Mela keeps no IP addresses and needs no account.
          </p>
        </section>
      }
    />
  );
}
