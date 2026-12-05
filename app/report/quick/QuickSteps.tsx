"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Alert, ArrowLeft, ArrowRight, Info, Plus, Send, Shield } from "@/components/icons";
import { getInstitution } from "@/lib/institutions";
import { shortSupport, uncoveredNeeds } from "@/lib/report";
import { InstitutionPicker } from "../InstitutionPicker";
import { WhoHurtYou } from "../WhoHurtYou";
import { useReport, type AttachmentKind } from "../ReportContext";
import { AttachmentRow, btn, card, Notice, PageTitle } from "../ui";

const kindOf = (f: File): AttachmentKind | null =>
  f.type.startsWith("audio/") ? "Audio" : f.type.startsWith("image/") ? "Photo" : f.type.startsWith("video/") ? "Video" : null;

export function QuickInstitution() {
  const { draft } = useReport();
  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <PageTitle title="Choose receiving institution" text="Mela never assigns an institution automatically. Select one receiving institution below — each additional institution requires separate Informed Consent." />
      <div className="mt-6"><WhoHurtYou /></div>
      <div className="mt-6"><InstitutionPicker /></div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-lilac-200 pt-6">
        <Link href="/report/quick" className={btn.secondary}><ArrowLeft width={14} height={14} /> Back to Quick Report</Link>
        <div className="flex items-center gap-3">
          {!draft.institution && <span className="text-[12px] text-muted">Select an institution to continue</span>}
          {draft.institution ? (
            <Link href="/report/quick/attachments" className={btn.primary}>Continue to Attachments <ArrowRight width={14} height={14} /></Link>
          ) : (
            <button disabled className={btn.primary}>Continue to Attachments <ArrowRight width={14} height={14} /></button>
          )}
        </div>
      </div>
    </div>
  );
}

export function QuickAttachments() {
  const { attachments, addFiles, removeAttachment } = useReport();
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const errors: string[] = [];
    const groups = new Map<AttachmentKind, File[]>();
    for (const f of Array.from(files)) {
      const k = kindOf(f);
      if (!k) errors.push(`${f.name} is not an audio, photo, or video file.`);
      else groups.set(k, [...(groups.get(k) ?? []), f]);
    }
    groups.forEach((list, k) => {
      const e = addFiles(k, list);
      if (e) errors.push(e);
    });
    setError(errors.join(" ") || null);
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <PageTitle title="Combined Report & Attachments" text="Sensitive thumbnails are hidden by default. Only attach files when safe to do so — never put yourself at risk to collect evidence." />
      <div className="mt-5">
        <Notice tone="amber" icon={<Shield width={14} height={14} />}>
          Photos, videos, and audio may reveal faces, locations, or file metadata. You can exclude any attachment on the next review step.
        </Notice>
      </div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <div className="space-y-3">
          {attachments.length === 0 && (
            <div className="rounded-2xl border border-dashed border-lilac-300 bg-white p-8 text-center text-[13px] text-muted">
              No attachments. That&apos;s fine — attachments are optional.
            </div>
          )}
          {attachments.map((a) => (
            <AttachmentRow key={a.id} a={a} actions={<button onClick={() => removeAttachment(a.id)} className="px-2 text-[11px] font-medium text-red-700 hover:underline">Remove</button>} />
          ))}
        </div>
        <aside className={card}>
          <h2 className="font-semibold">Safeguarding &amp; File Limits</h2>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            Mela does not support unrestricted sharing of intimate images or sexual material involving children. Intended production storage uses private encryption and strict retention policies.
          </p>
          <p className="mt-2 text-[11px] text-muted">Limits: audio and photos up to 25 MB, video up to 100 MB.</p>
          <button onClick={() => input.current?.click()} className={`${btn.soft} mt-4 w-full text-[12px]`}><Plus width={14} height={14} /> Add Another File</button>
          <input ref={input} type="file" accept="audio/*,image/*,video/*" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
          {error && <p role="alert" className="mt-2 text-[12px] text-red-700">{error}</p>}
        </aside>
      </div>
      <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-lilac-200 pt-6">
        <Link href="/report/quick" className={btn.secondary}>Back to Quick Report</Link>
        <Link href="/report/quick/share" className={btn.primary}>Review Sharing &amp; Institution <ArrowRight width={14} height={14} /></Link>
      </div>
    </div>
  );
}

export function QuickShare() {
  const router = useRouter();
  const { draft, attachments, setInclude, submit } = useReport();
  const inst = draft.institution ? getInstitution(draft.institution) : undefined;
  // Consent is tied to the exact institution + attachment scope; any change invalidates it.
  const scope = `${draft.institution}|${attachments.filter((a) => a.include).map((a) => a.id).join(",")}|${draft.story.trim().length > 0}`;
  const [consentFor, setConsentFor] = useState<string | null>(null);
  const consent = consentFor === scope;
  const gaps = inst ? uncoveredNeeds(inst, draft.supports) : [];

  if (!inst) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <PageTitle title="Information Sharing & Attachment Review" />
        <div className="mt-5"><Notice>Choose a receiving institution before reviewing what will be shared.</Notice></div>
        <Link href="/report/quick/institution" className={`${btn.primary} mt-6`}>Choose Institution <ArrowRight width={14} height={14} /></Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <PageTitle title="Information Sharing & Attachment Review" text="Control what is included in this referral. Exclude any optional attachment before authorizing Informed Consent." />
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <div className="space-y-5">
          <section className={card}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-semibold">Receiving Institution: {inst.name}</h2>
              <Link href="/report/quick/institution" className="shrink-0 text-[11px] font-medium text-plum-800 hover:underline">Change</Link>
            </div>
            {gaps.length > 0 && (
              <div className="mt-4">
                <Notice tone="amber" icon={<Alert width={14} height={14} />}>
                  <strong>Coverage note:</strong> {inst.shortName ?? inst.name} covers <strong>{inst.supports.map((s) => shortSupport[s]).join(", ")}</strong>. Your additional requested need
                  {gaps.length > 1 ? "s" : ""} (<strong>{gaps.map((g) => shortSupport[g.need]).join(", ")}</strong>) {gaps.length > 1 ? "are" : "is"} not covered by this referral
                  {gaps[0].alternative && <> — you can request {shortSupport[gaps[0].need].toLowerCase()} separately from <Link href={`/support/${gaps[0].alternative.slug}`} className="font-medium underline">{gaps[0].alternative.name}</Link></>}.
                </Notice>
              </div>
            )}
          </section>

          <section className={card}>
            <h2 className="font-semibold">Content &amp; Attachments Proposed for Sharing</h2>
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-lilac-200 bg-lilac-50 p-4">
                <div className="flex items-start justify-between">
                  <p className="text-[11px] font-medium text-plum-800">Text Description</p>
                  <Link href="/report/quick" className="text-[11px] font-medium text-plum-800 hover:underline">Edit</Link>
                </div>
                <p className="mt-1 text-[12px] text-muted">
                  {draft.story.trim() ? "Included in sharing scope (edited in Quick Report)." : "No written description — nothing shared."}
                </p>
              </div>
              {attachments.map((a) => (
                <label key={a.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-lilac-200 bg-lilac-50 p-4">
                  <input type="checkbox" checked={a.include} onChange={(e) => setInclude(a.id, e.target.checked)} className="h-4 w-4 accent-plum-800" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{a.name}</span>
                    <span className="block text-[11px] text-muted">
                      {a.include ? `Include ${a.kind === "Audio" ? "audio recording" : a.kind.toLowerCase()} in this referral` : "Excluded from this referral (unchecked)"}
                    </span>
                  </span>
                  <span className={`text-[11px] font-medium ${a.include ? "text-emerald-700" : "text-muted"}`}>{a.include ? "Included" : "Excluded"}</span>
                </label>
              ))}
              {attachments.length === 0 && <p className="text-[12px] text-muted">No attachments added.</p>}
            </div>
          </section>
        </div>

        <aside className={card}>
          <h2 className="font-semibold">Informed Consent</h2>
          <p className="mt-2 text-[12px] text-muted">
            If you change the institution or attachments, you must re-confirm consent. Submission stays disabled until checked.
          </p>
          <label className="mt-4 flex items-start gap-3 rounded-xl border border-lilac-200 bg-lilac-50 p-4 text-[12px]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsentFor(e.target.checked ? scope : null)} className="mt-0.5 h-4 w-4 accent-plum-800" />
            I authorize sharing the selected items with {inst.shortName ?? inst.name}.
          </label>
          <button
            disabled={!consent}
            onClick={() => { if (submit()) router.push("/report/confirmation"); }}
            className={`${btn.primary} mt-4 w-full`}
          >
            Submit Referral <Send width={14} height={14} />
          </button>
          <p className="mt-3 flex gap-1.5 text-[11px] text-muted"><Info width={12} height={12} className="mt-0.5 shrink-0" /> Encrypted on submission. Only the institution you choose can open it.</p>
        </aside>
      </div>
      <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-lilac-200 pt-6">
        <Link href="/report/quick/attachments" className={btn.secondary}><ArrowLeft width={14} height={14} /> Back to Attachments</Link>
        <Link href="/report/quick" className={btn.secondary}>Edit Quick Report</Link>
      </div>
    </div>
  );
}
