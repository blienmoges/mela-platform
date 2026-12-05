"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { SupportId } from "@/lib/institutions";
import { contactMethods, contactTimes, regions, timeframes } from "@/lib/report";
import { useReferrals, type Referral } from "@/lib/referrals";
import { contextLabel, incidentLabels } from "./summary";
import { contactToApi, incidentsToApi, regionToApi, supportsToApi, timeframeToApi } from "@/lib/api";

export type AttachmentKind = "Audio" | "Photo" | "Video";

export type Attachment = {
  id: number;
  name: string;
  kind: AttachmentKind;
  mime: string;
  size: number;
  url: string;
  include: boolean;
  duration?: number;
};

export type Draft = {
  types: string[];
  region: string;
  timeframe: string;
  situation: string;
  contactMethod: string;
  phone: string;
  contactTime: string;
  story: string;
  supports: SupportId[];
  institution: string | null;
  /** Who hurt her (optional); see lib/report perpetratorRelationships. */
  relationship: string;
  /** Institutions the person is connected to: never receive her report. */
  avoid: string[];
};

const emptyDraft: Draft = {
  types: [],
  region: regions[0],
  timeframe: timeframes[0],
  situation: "",
  contactMethod: contactMethods[0],
  phone: "",
  contactTime: contactTimes[0],
  story: "",
  supports: [],
  institution: null,
  relationship: "",
  avoid: [],
};

/** Size limits per kind, in bytes. */
export const fileLimits: Record<AttachmentKind, number> = {
  Audio: 25e6,
  Photo: 25e6,
  Video: 100e6,
};

type Ctx = {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
  attachments: Attachment[];
  addFiles: (kind: AttachmentKind, files: FileList | File[] | null) => string | null;
  addBlob: (blob: Blob, name: string, kind: AttachmentKind, duration?: number) => void;
  removeAttachment: (id: number) => void;
  setInclude: (id: number, include: boolean) => void;
  guidedStep: number;
  setGuidedStep: (n: number) => void;
  voiceReturn: "/report/quick" | "/report/guided";
  setVoiceReturn: (p: "/report/quick" | "/report/guided") => void;
  submit: () => Referral | null;
  reset: () => void;
};

const ReportCtx = createContext<Ctx | null>(null);

export function ReportProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [guidedStep, setGuidedStep] = useState(0);
  const [voiceReturn, setVoiceReturn] = useState<Ctx["voiceReturn"]>("/report/quick");
  const { create } = useReferrals();
  const nextId = useRef(1);
  const urls = useRef(new Set<string>());

  // Free every object URL when the reporting area is left.
  useEffect(() => {
    const set = urls.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const update = useCallback((patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch })), []);

  const addBlob = useCallback((blob: Blob, name: string, kind: AttachmentKind, duration?: number) => {
    const url = URL.createObjectURL(blob);
    urls.current.add(url);
    const att: Attachment = { id: nextId.current++, name, kind, mime: blob.type, size: blob.size, url, include: true, duration };
    setAttachments((a) => [...a, att]);
  }, []);

  const addFiles = useCallback(
    (kind: AttachmentKind, files: FileList | File[] | null) => {
      if (!files) return null;
      const list = Array.from(files);
      const tooBig = list.filter((f) => f.size > fileLimits[kind]);
      list.filter((f) => f.size <= fileLimits[kind]).forEach((f) => addBlob(f, f.name, kind));
      return tooBig.length
        ? `${tooBig.map((f) => f.name).join(", ")} ${tooBig.length > 1 ? "are" : "is"} over the ${fileLimits[kind] / 1e6} MB limit and was not added.`
        : null;
    },
    [addBlob],
  );

  const removeAttachment = useCallback((id: number) => {
    setAttachments((a) => {
      const gone = a.find((x) => x.id === id);
      if (gone) {
        URL.revokeObjectURL(gone.url);
        urls.current.delete(gone.url);
      }
      return a.filter((x) => x.id !== id);
    });
  }, []);

  const setInclude = useCallback(
    (id: number, include: boolean) => setAttachments((a) => a.map((x) => (x.id === id ? { ...x, include } : x))),
    [],
  );

  const reset = useCallback(() => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current.clear();
    setAttachments([]);
    setDraft(emptyDraft);
    setGuidedStep(0);
  }, []);

  const submit = useCallback(() => {
    if (!draft.institution) return null;
    const included = attachments.filter((a) => a.include);
    const r = create({
      kind: "report",
      institution: draft.institution,
      supports: draft.supports,
      scope: {
        incident: draft.types.includes("unspecified") ? [] : incidentLabels(draft),
        context: contextLabel(draft).replace(/(Region|Timeframe): /g, ""),
        story: draft.story.trim(),
        files: included.map(({ name, kind, size, url, duration }) => ({ name, kind, size, url, duration })),
        excluded: attachments.length - included.length,
        purpose: "Review of requested support and care preparation",
      },
      contact: { method: draft.contactMethod, phone: draft.phone.trim(), time: draft.contactTime },
      submission: {
        type: "report",
        report: {
          incident_types: incidentsToApi(draft.types),
          region: regionToApi(draft.region),
          when: timeframeToApi(draft.timeframe) ?? null,
          situational_context: draft.situation && draft.situation !== "Prefer not to answer" ? draft.situation : null,
          contact_method: contactToApi(draft.contactMethod),
          safe_contact: draft.phone.trim() || null,
          safe_times: draft.contactTime.toLowerCase(),
          narrative: draft.story.trim() || null,
          needs: supportsToApi(draft.supports),
          preferred_language: document.documentElement.lang === "am" ? "am" : "en",
          perpetrator_relationship: draft.relationship || null,
          avoid_institutions: draft.avoid,
        },
        files: attachments.map(({ url, name, mime, include }) => ({ url, name, mime, include })),
      },
    });
    // Included files now belong to the referral; keep their URLs alive.
    included.forEach((a) => urls.current.delete(a.url));
    reset();
    return r;
  }, [draft, attachments, create, reset]);

  const value = useMemo<Ctx>(
    () => ({
      draft, update, attachments, addFiles, addBlob, removeAttachment, setInclude,
      guidedStep, setGuidedStep, voiceReturn, setVoiceReturn, submit, reset,
    }),
    [draft, update, attachments, addFiles, addBlob, removeAttachment, setInclude, guidedStep, voiceReturn, submit, reset],
  );

  return <ReportCtx.Provider value={value}>{children}</ReportCtx.Provider>;
}

export function useReport() {
  const ctx = useContext(ReportCtx);
  if (!ctx) throw new Error("useReport must be used inside ReportProvider");
  return ctx;
}
