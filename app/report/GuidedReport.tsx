"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Info, Send, Shield, Sparkle, X } from "@/components/icons";
import { SimpleFooter } from "@/components/SiteFooter";
import { getInstitution } from "@/lib/institutions";
import { reportFooterLinks } from "@/lib/footers";
import {
  blockedInstitutions,
  contactMethods, contactTimes, incidentTypes, regions, situations, supportOptions, timeframes,
} from "@/lib/report";
import { AttachButtons } from "./AttachButtons";
import { InstitutionPicker } from "./InstitutionPicker";
import { WhoHurtYou } from "./WhoHurtYou";
import { useReport } from "./ReportContext";
import { contextLabel, incidentLabels, scopeSentence, sharingSummary, supportsLabel } from "./summary";
import { AttachmentRow, btn, card, Notice, PageTitle, Select, Stepper } from "./ui";

function CheckCard({ checked, onChange, title, text, type = "checkbox", name }: { checked: boolean; onChange: () => void; title: string; text?: string; type?: "checkbox" | "radio"; name?: string }) {
  return (
    <label className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${checked ? "border-plum-700 bg-lilac-100 ring-1 ring-plum-700" : "border-lilac-200 bg-white hover:border-plum-600"}`}>
      <input type={type} name={name} checked={checked} onChange={onChange} className="mt-0.5 h-4 w-4 shrink-0 accent-plum-800" />
      <span>
        <span className={`block ${text ? "text-[14px] font-semibold" : "text-[12px]"}`}>{title}</span>
        {text && <span className="block text-[12px] text-muted">{text}</span>}
      </span>
    </label>
  );
}

function ReviewSection({ title, children, onEdit }: { title: string; children: ReactNode; onEdit: () => void }) {
  return (
    <section className={card}>
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-semibold">{title}</h2>
        <button onClick={onEdit} className="rounded border border-lilac-200 px-3 py-1 text-[11px] font-medium hover:border-plum-600">Edit</button>
      </div>
      <div className="mt-1 text-[12px] text-muted">{children}</div>
    </section>
  );
}

export function GuidedReport() {
  const router = useRouter();
  const { draft, update, attachments, removeAttachment, setInclude, guidedStep: step, setGuidedStep, submit, reset } = useReport();
  const blocked = blockedInstitutions(draft.relationship, draft.avoid);
  const [consent, setConsent] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const inst = draft.institution ? getInstitution(draft.institution) : undefined;

  const go = (n: number) => {
    setGuidedStep(n);
    setConsent(false);
    topRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const toggleType = (id: string) => {
    const t = draft.types;
    if (id === "unspecified") return update({ types: t.includes(id) ? [] : [id] });
    const without = t.filter((x) => x !== "unspecified");
    update({ types: without.includes(id) ? without.filter((x) => x !== id) : [...without, id] });
  };

  const toggleSupport = (id: (typeof supportOptions)[number]["id"]) => {
    const s = draft.supports;
    if (id === "unsure") return update({ supports: s.includes(id) ? [] : [id] });
    const without = s.filter((x) => x !== "unsure");
    update({ supports: without.includes(id) ? without.filter((x) => x !== id) : [...without, id] });
  };

  const onSubmit = () => {
    if (submit()) router.push("/report/confirmation");
  };

  const summary = sharingSummary(draft, attachments);

  const backBtn =
    step === 0 ? (
      <Link href="/report" className={btn.secondary}><ArrowLeft width={14} height={14} /> Back</Link>
    ) : (
      <button onClick={() => go(step - 1)} className={btn.secondary}><ArrowLeft width={14} height={14} /> Back</button>
    );

  const skip = <button onClick={() => go(step + 1)} className={`${btn.secondary} text-plum-800`}>Skip this step</button>;
  const next = (label = "Continue", disabled = false) => (
    <button onClick={() => go(step + 1)} disabled={disabled} className={btn.primary}>{label} <ArrowRight width={14} height={14} /></button>
  );

  const footerRow = (right: ReactNode, left: ReactNode = backBtn) => (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-lilac-200 pt-6">
      {left}
      <div className="flex gap-3">{right}</div>
    </div>
  );

  return (
    <>
      <main className="flex-1 bg-lilac-50">
        <div ref={topRef} className="mx-auto max-w-4xl scroll-mt-24 px-6 py-8">
          <Stepper current={step} />

          {step === 0 && (
            <div className="mt-5">
              <div className="rounded-2xl border border-lilac-300 bg-lilac-100 px-5 py-4">
                <p className="text-[15px] font-semibold text-plum-900">What happened is not your fault.</p>
                <p className="mt-1 text-[13px] text-plum-900/80">You decide what to share. You can skip any question, pause, or stop at any time, and nothing is sent until you give consent at the end.</p>
              </div>
              <div className="mt-3"><Notice>Pilot: your report is encrypted on submission and only the institution you choose can open it. Partner institutions are being onboarded.</Notice></div>
              <div className="mt-6">
                <PageTitle title="Tell us what kind of support you may need." text="Answering these questions is completely voluntary. You do not need to know the exact legal terms, and you may select more than one option or skip this step." />
              </div>
              <fieldset className="mt-6 grid gap-3 sm:grid-cols-2">
                <legend className="sr-only">Kinds of experience</legend>
                {incidentTypes.map((t) => (
                  <CheckCard key={t.id} checked={draft.types.includes(t.id)} onChange={() => toggleType(t.id)} title={t.title} text={t.text} />
                ))}
              </fieldset>
              {footerRow(<>{skip}{next()}</>)}
            </div>
          )}

          {step === 1 && (
            <div className="mt-5">
              <Notice icon={<Shield width={14} height={14} />}>To protect your privacy, Mela does not require names, ID numbers, exact addresses, or perpetrator identities.</Notice>
              <div className="mt-6">
                <PageTitle title="Optional general context" text="Share only broad context if it helps match nearby support. Every field below is optional." />
              </div>
              <section className={`${card} mt-6`}>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Select label="Broad region (optional)" value={draft.region} onChange={(region) => update({ region })} options={regions} hint="Used only to filter nearby regional institutions." />
                  <Select label="General timeframe (optional)" value={draft.timeframe} onChange={(timeframe) => update({ timeframe })} options={timeframes} hint="Helps prioritize time-sensitive healthcare options if needed." />
                </div>
                <fieldset className="mt-6">
                  <legend className="text-[12px] font-semibold">Situational context (optional)</legend>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    {situations.map((s) => (
                      <CheckCard key={s} type="radio" name="situation" checked={draft.situation === s} onChange={() => update({ situation: s })} title={s} />
                    ))}
                  </div>
                </fieldset>
                <div className="mt-6 border-t border-lilac-200 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12px] font-semibold">Safe contact preference (optional)</p>
                    <Link href="/track" className="text-[11px] font-medium text-plum-800 hover:underline">Save &amp; return to Track My Request →</Link>
                  </div>
                  <div className="mt-3 grid gap-4 sm:grid-cols-3">
                    <Select label="Preferred contact method" value={draft.contactMethod} onChange={(contactMethod) => update({ contactMethod })} options={contactMethods} />
                    <label className="block">
                      <span className="text-[12px] font-semibold">Safe phone number (optional)</span>
                      <input type="tel" value={draft.phone} onChange={(e) => update({ phone: e.target.value })} placeholder="+251 9XX XXX XXX" className="mt-1.5 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none" />
                    </label>
                    <Select label="Best time to reach you" value={draft.contactTime} onChange={(contactTime) => update({ contactTime })} options={contactTimes} />
                  </div>
                </div>
              </section>
              <div className="mt-5"><WhoHurtYou /></div>
              {footerRow(<>{skip}{next()}</>)}
            </div>
          )}

          {step === 2 && (
            <div className="mt-6">
              <PageTitle title="Tell us in your own way (optional)" text="Share a written note, record or upload voice, or attach photos or video — or skip this step completely." />
              <section className={`${card} mt-6`}>
                <label className="block">
                  <span className="text-[12px] font-semibold">Written description (optional)</span>
                  <textarea value={draft.story} onChange={(e) => update({ story: e.target.value })} rows={5} placeholder="Write in English or Amharic at your own pace. You do not need to include names or exact addresses." className="mt-2 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none" />
                </label>
                <div className="mt-5 border-t border-lilac-200 pt-5">
                  <p className="mb-3 text-[12px] font-semibold">Add voice, photos, or video (optional)</p>
                  <AttachButtons from="/report/guided" />
                </div>
                <div className="mt-5 border-t border-lilac-200 pt-5">
                  <p className="text-[12px] font-semibold">Selected attachments ({attachments.length})</p>
                  {attachments.length === 0 ? (
                    <p className="mt-2 text-[12px] text-muted">No attachments added.</p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {attachments.map((a) => (
                        <AttachmentRow key={a.id} a={a} actions={<button onClick={() => removeAttachment(a.id)} className="rounded border border-lilac-200 px-3 py-1 text-[11px] font-medium text-red-700 hover:border-red-400">Remove</button>} />
                      ))}
                    </div>
                  )}
                </div>
                <div className="mt-5">
                  <Notice icon={<Shield width={14} height={14} />}>
                    Mela never activates your microphone or camera automatically. Attached files may contain metadata, voices, or location details — do not collect media if doing so puts you at risk. Sensitive media storage remains inactive in this preview.
                  </Notice>
                </div>
              </section>
              {footerRow(<>{skip}{next()}</>)}
            </div>
          )}

          {step === 3 && (
            <div className="mt-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <PageTitle title="What kind of support would help most?" text="Select one or more support areas to see relevant Ethiopian support institutions." />
                <Link href="/ai-navigator" target="_blank" className={`${btn.soft} text-[12px]`}><Sparkle width={14} height={14} /> Ask Mela AI Navigator</Link>
              </div>
              <fieldset className="mt-6 grid gap-3 sm:grid-cols-2">
                <legend className="sr-only">Support areas</legend>
                {supportOptions.map((s) => (
                  <CheckCard key={s.id} checked={draft.supports.includes(s.id)} onChange={() => toggleSupport(s.id)} title={s.title} text={s.text} />
                ))}
              </fieldset>
              {footerRow(next("Continue to Institutions"))}
            </div>
          )}

          {step === 4 && (
            <div className="mt-6">
              <PageTitle title="Choose receiving institution" text="Mela never assigns an institution automatically. Select one receiving institution below — each additional institution requires separate Informed Consent." />
              <div className="mt-6"><InstitutionPicker /></div>
              {footerRow(
                <>
                  {!inst && <span className="self-center text-[12px] text-muted">Select an institution to continue</span>}
                  {next("Continue to Review", !inst)}
                </>,
              )}
            </div>
          )}

          {step === 5 && (
            <div className="mt-6">
              <PageTitle title="Review your information" text="Nothing has been shared yet. Edit any section or exclude optional attachments before moving to consent." />
              <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
                <div className="space-y-4">
                  <ReviewSection title="Selected Incident Categories" onEdit={() => go(0)}>
                    {incidentLabels(draft).join(", ") || "None selected — not shared"}
                  </ReviewSection>
                  <ReviewSection title="Optional Context" onEdit={() => go(1)}>
                    {contextLabel(draft) || "None provided — not shared"}
                    {draft.phone.trim() && <span className="block">Safe contact: {draft.contactMethod} • {draft.contactTime}</span>}
                  </ReviewSection>
                  <ReviewSection title="Your Description & Optional Attachments" onEdit={() => go(2)}>
                    {draft.story.trim() ? "Text note included" : "No written note"}
                    {attachments.length > 0 && " • Select which optional files to share:"}
                    {attachments.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {attachments.map((a) => (
                          <li key={a.id} className="flex items-center justify-between gap-3 rounded-lg border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[12px] text-ink">
                            <span className="truncate">{a.name} <span className="text-muted">({a.kind})</span></span>
                            <label className="flex shrink-0 items-center gap-2 text-[11px]">
                              <input type="checkbox" checked={a.include} onChange={(e) => setInclude(a.id, e.target.checked)} className="accent-plum-800" />
                              {a.include ? "Include in referral" : "Excluded from sharing"}
                            </label>
                          </li>
                        ))}
                      </ul>
                    )}
                  </ReviewSection>
                  <ReviewSection title="Requested Support" onEdit={() => go(3)}>
                    {supportsLabel(draft) || "None selected"}
                  </ReviewSection>
                  <ReviewSection title="Receiving Institution" onEdit={() => go(4)}>
                    {inst ? `${inst.name} — ${inst.region}` : "Not selected"}
                  </ReviewSection>
                  {blocked.size > 0 && (
                    <ReviewSection title="Never Sent To (your safety)" onEdit={() => go(1)}>
                      {[...blocked.keys()].map((s) => getInstitution(s)?.name ?? s).join(", ")}
                    </ReviewSection>
                  )}
                </div>
                <aside className={card}>
                  <h2 className="font-semibold">Sharing Summary</h2>
                  <p className="mt-4 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Will be shared</p>
                  <ul className="mt-2 space-y-1.5 text-[12px]">
                    {summary.share.length ? summary.share.map((s) => <li key={s} className="flex gap-2"><span className="text-emerald-700">✓</span>{s}</li>) : <li className="text-muted">Only your request for support</li>}
                  </ul>
                  <p className="mt-4 border-t border-lilac-200 pt-4 text-[10px] font-semibold uppercase tracking-wide text-red-700">Will not be shared</p>
                  <ul className="mt-2 space-y-1.5 text-[12px]">
                    {summary.keep.map((s) => <li key={s} className="flex gap-2"><X width={12} height={12} className="mt-0.5 text-red-700" />{s}</li>)}
                  </ul>
                </aside>
              </div>
              {footerRow(next("Proceed to Consent", !inst))}
            </div>
          )}

          {step === 6 && inst && (
            <div className="mt-5">
              <Notice>Your referral is encrypted and sealed so that only the institution you choose can open it. You can withdraw it anytime.</Notice>
              <div className="mt-6">
                <PageTitle title="Informed Consent" text="Consent is specific to the receiving institution and the exact scope below. Changing the institution or information-sharing scope requires renewed consent." />
              </div>
              <section className={`${card} mt-6`}>
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <h2 className="font-semibold">Receiving institution</h2>
                    <p className="mt-1 text-[12px] text-muted">Only <strong className="text-ink">{inst.name}</strong>. No other organization or police agency is notified.</p>
                  </div>
                  <div>
                    <h2 className="font-semibold">Purpose of sharing</h2>
                    <p className="mt-1 text-[12px] text-muted">So the receiving institution can review your requested support and prepare appropriate care.</p>
                  </div>
                  <div>
                    <h2 className="font-semibold">Exact scope authorized</h2>
                    <p className="mt-1 text-[12px] text-muted">{scopeSentence(draft, attachments)}</p>
                  </div>
                  <div>
                    <h2 className="font-semibold">Withdrawal &amp; limitations</h2>
                    <p className="mt-1 text-[12px] text-muted">You may withdraw anytime using your private token, though withdrawal cannot automatically erase records already received by an institution.</p>
                  </div>
                </div>
                <label className="mt-6 flex items-start gap-3 rounded-xl border border-lilac-200 bg-lilac-50 p-4 text-[13px]">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-plum-800" />
                  <span>I understand what information will be shared with <strong>{inst.name}</strong> and explicitly authorize submitting this referral.</span>
                </label>
              </section>
              {footerRow(
                <button onClick={onSubmit} disabled={!consent} className={btn.primary}>Submit Referral <Send width={14} height={14} /></button>,
                <div className="flex gap-2">
                  <button onClick={() => go(5)} className={btn.secondary}><ArrowLeft width={14} height={14} /> Back to Review</button>
                  <button
                    onClick={() => {
                      if (confirm("Cancel this report? Everything you entered will be cleared.")) {
                        reset();
                        router.push("/report");
                      }
                    }}
                    className={btn.ghost}
                  >
                    Cancel
                  </button>
                </div>,
              )}
            </div>
          )}

          {step === 6 && !inst && (
            <div className="mt-6">
              <Notice icon={<Info width={14} height={14} />}>Choose a receiving institution before giving consent.</Notice>
              {footerRow(<button onClick={() => go(4)} className={btn.primary}>Choose Institution</button>)}
            </div>
          )}
        </div>
      </main>
      <SimpleFooter
        tagline={step === 6 ? "Explicit Institution-Specific Consent" : "Confidential Guided Reporting"}
        links={reportFooterLinks}
      />
    </>
  );
}
