import { incidentTypes, regions, shortSupport, supportTitle, timeframes } from "@/lib/report";
import type { Attachment, Draft } from "./ReportContext";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function describeAttachments(list: Attachment[]) {
  const counts = { Audio: 0, Photo: 0, Video: 0 };
  list.forEach((a) => counts[a.kind]++);
  return [
    counts.Audio && plural(counts.Audio, "audio file"),
    counts.Photo && plural(counts.Photo, "photo"),
    counts.Video && plural(counts.Video, "video"),
  ].filter(Boolean).join(", ");
}

export function incidentLabels(d: Draft) {
  return d.types.map((t) => incidentTypes.find((x) => x.id === t)?.title ?? t);
}

export function contextLabel(d: Draft) {
  const parts = [];
  if (d.region !== regions[0]) parts.push(`Region: ${d.region}`);
  if (d.timeframe !== timeframes[0]) parts.push(`Timeframe: ${d.timeframe}`);
  if (d.situation && d.situation !== "Prefer not to answer") parts.push(d.situation);
  return parts.join(" • ");
}

export function supportsLabel(d: Draft, short = false) {
  return d.supports.map((s) => (short ? shortSupport[s] : supportTitle(s))).join(", ");
}

export function sharingSummary(d: Draft, attachments: Attachment[]) {
  const included = attachments.filter((a) => a.include);
  const excluded = attachments.filter((a) => !a.include);
  const share: string[] = [];
  const keep: string[] = [];

  if (d.types.length && !d.types.includes("unspecified")) share.push("Selected incident categories");
  const ctx = [d.region !== regions[0] && "broad region", d.timeframe !== timeframes[0] && "timeframe"].filter(Boolean);
  if (ctx.length) share.push(ctx.join(" & ").replace(/^./, (c) => c.toUpperCase()));
  const story = [d.story.trim() && "Written note", included.length && describeAttachments(included)].filter(Boolean);
  if (story.length) share.push(story.join(" & "));
  if (d.supports.length) share.push("Requested support categories");
  if (d.phone.trim()) share.push("Safe contact preference");

  if (excluded.length) keep.push(`Excluded ${describeAttachments(excluded)}`);
  keep.push("Your name or identity", "Police or other agencies");
  return { share, keep, included, excluded };
}

export function scopeSentence(d: Draft, attachments: Attachment[]) {
  const { included, excluded } = sharingSummary(d, attachments);
  const parts = [];
  if (d.types.length && !d.types.includes("unspecified")) parts.push("selected categories");
  if (d.region !== regions[0]) parts.push(`broad region (${d.region})`);
  if (d.timeframe !== timeframes[0]) parts.push("timeframe");
  if (d.supports.length) parts.push("requested support types");
  if (d.story.trim()) parts.push("your written note");
  const att = [included.length && describeAttachments(included), excluded.length && `${describeAttachments(excluded)} excluded`].filter(Boolean).join("; ");
  if (att) parts.push(`included attachments (${att})`);
  if (!parts.length) return "Only your request for support. No incident details or attachments.";
  const s = parts.join(", ");
  return s[0].toUpperCase() + s.slice(1) + ".";
}
