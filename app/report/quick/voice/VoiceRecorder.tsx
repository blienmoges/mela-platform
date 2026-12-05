"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Doc, Mic, Play, Stop, Trash, Waveform } from "@/components/icons";
import { formatDuration, formatSize } from "@/lib/report";
import { useReport } from "../../ReportContext";
import { btn, card } from "../../ui";

type Status = "idle" | "recording" | "error";

export function VoiceRecorder() {
  const { attachments, addBlob, addFiles, removeAttachment, voiceReturn } = useReport();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [playing, setPlaying] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const keep = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const elapsed = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);

  const audio = attachments.filter((a) => a.kind === "Audio");
  // Only audio added on this page is previewed here.
  const [baseline] = useState(() => Math.max(0, ...attachments.map((a) => a.id)));
  const last = audio.filter((a) => a.id > baseline).at(-1) ?? null;
  const backLabel = voiceReturn === "/report/guided" ? "Back to Guided Report" : "Back to Quick Report";

  const stopTracks = () => {
    clearInterval(timer.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };

  useEffect(() => () => {
    keep.current = false;
    if (recorder.current?.state === "recording") recorder.current.stop();
    stopTracks();
  }, []);

  const start = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setStatus("error");
      setError("This browser does not support in-page recording. You can upload an existing audio file instead.");
      return;
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setStatus("error");
      setError("Microphone access was not allowed. Nothing was recorded. You can upload an existing audio file instead.");
      return;
    }
    chunks.current = [];
    keep.current = false;
    const rec = new MediaRecorder(stream.current);
    rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    rec.onstop = () => {
      stopTracks();
      if (!keep.current) return;
      const type = rec.mimeType || "audio/webm";
      const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
      const n = String(audio.length + 1).padStart(2, "0");
      const duration = elapsed.current;
      addBlob(new Blob(chunks.current, { type }), `voice-note-${n}.${ext}`, "Audio", duration);
    };
    recorder.current = rec;
    rec.start();
    elapsed.current = 0;
    setSeconds(0);
    timer.current = setInterval(() => {
      elapsed.current += 1;
      setSeconds(elapsed.current);
    }, 1000);
    setStatus("recording");
  };

  const stop = (save: boolean) => {
    keep.current = save;
    if (recorder.current?.state === "recording") recorder.current.stop();
    else stopTracks();
    setStatus("idle");
    if (!save) setSeconds(0);
  };

  const recordAgain = () => {
    if (last) removeAttachment(last.id);
    setPlaying(false);
    start();
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <Link href={voiceReturn} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-plum-800 hover:underline">
        <ArrowLeft width={13} height={13} /> {backLabel}
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Voice Report</h1>
      <p className="mt-1 max-w-2xl text-[13px] text-muted">
        Record audio only when you click Record, or upload an existing audio file. Private voice recordings are never sent to AI for automatic transcription.
      </p>

      <div className="mt-6 grid items-start gap-5 md:grid-cols-[1.2fr_1fr]">
        <section className={`${card} text-center`}>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] ${status === "recording" ? "bg-red-50 text-red-700" : "bg-lilac-100 text-muted"}`}>
            <Mic width={11} height={11} /> {status === "recording" ? "Recording in progress" : "Microphone off"}
          </span>
          <div className={`mx-auto mt-5 grid h-20 w-20 place-items-center rounded-full border-2 ${status === "recording" ? "animate-pulse border-plum-700 bg-lilac-200 text-plum-800" : "border-lilac-300 bg-lilac-100 text-plum-700"}`}>
            <Waveform width={26} height={26} />
          </div>
          <p className="mt-4 text-4xl font-bold tabular-nums" aria-live="off">{formatDuration(seconds)}</p>
          <p className="mt-1 text-[12px] text-muted">Recording duration • Stored locally until you confirm</p>
          <div className="mt-5 flex justify-center gap-2">
            {status === "recording" ? (
              <>
                <button onClick={() => stop(true)} className="inline-flex items-center gap-2 rounded-md bg-red-700 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-red-800">
                  <Stop width={15} height={15} /> Stop &amp; Save Recording
                </button>
                <button onClick={() => stop(false)} className={btn.secondary}><Trash width={14} height={14} /> Discard</button>
              </>
            ) : (
              <button onClick={start} className={btn.primary}><Mic width={15} height={15} /> Start Recording</button>
            )}
          </div>
          {error && <p role="alert" className="mt-4 text-[12px] text-red-700">{error}</p>}
        </section>

        <div className="space-y-4">
          <section className={card}>
            <h2 className="font-semibold">Preview Recorded Audio</h2>
            {last ? (
              <div className="mt-3 rounded-xl border border-lilac-200 bg-lilac-50 p-3">
                <div className="flex items-center gap-3">
                  <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Hide player" : "Play"} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-plum-800 text-white">
                    <Play width={12} height={12} />
                  </button>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">{last.name}</span>
                    <span className="block text-[11px] text-muted">{last.duration !== undefined ? `${formatDuration(last.duration)} • ` : ""}{formatSize(last.size)}</span>
                  </span>
                  <button onClick={recordAgain} disabled={status === "recording"} className="text-[11px] font-medium text-plum-800 hover:underline disabled:opacity-50">Record again</button>
                </div>
                {playing && <audio src={last.url} controls autoPlay className="mt-3 w-full" />}
              </div>
            ) : (
              <p className="mt-2 text-[12px] text-muted">No recording yet.</p>
            )}
            {audio.length > 0 && (
              <Link href={voiceReturn} className="mt-3 inline-block text-[12px] font-medium text-plum-800 hover:underline">
                {audio.length} audio file{audio.length > 1 ? "s" : ""} attached • Return to report →
              </Link>
            )}
          </section>

          <section className={card}>
            <h2 className="font-semibold">Or Upload Existing Audio</h2>
            <p className="mt-1 text-[12px] text-muted">MP3, M4A, or WAV up to 25 MB. Files are not uploaded until you review and confirm.</p>
            <button onClick={() => fileInput.current?.click()} className={`${btn.soft} mt-4 w-full text-[12px]`}>
              <Doc width={14} height={14} /> Select Audio File
            </button>
            <input ref={fileInput} type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/*" hidden onChange={(e) => { setError(addFiles("Audio", e.target.files)); e.target.value = ""; }} />
          </section>
        </div>
      </div>
    </div>
  );
}
