"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Camera, Mic, Upload, Video } from "@/components/icons";
import { useReport, type AttachmentKind } from "./ReportContext";

const item = "inline-flex items-center gap-2 rounded-md border border-lilac-200 bg-white px-4 py-2 text-[12px] font-medium hover:border-plum-600";
const accept: Record<AttachmentKind, string> = { Audio: "audio/*", Photo: "image/*", Video: "video/*" };

function FilePickButton({ kind, onError, children }: { kind: AttachmentKind; onError: (e: string | null) => void; children: ReactNode }) {
  const { addFiles } = useReport();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => input.current?.click()} className={item}>{children}</button>
      <input
        ref={input}
        type="file"
        accept={accept[kind]}
        multiple
        hidden
        onChange={(e) => {
          onError(addFiles(kind, e.target.files));
          e.target.value = "";
        }}
      />
    </>
  );
}

export function AttachButtons({ from }: { from: "/report/quick" | "/report/guided" }) {
  const { setVoiceReturn } = useReport();
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Link href="/report/quick/voice" onClick={() => setVoiceReturn(from)} className="inline-flex items-center gap-2 rounded-md bg-lilac-200 px-4 py-2 text-[12px] font-medium text-plum-900 hover:bg-lilac-300">
          <Mic width={14} height={14} /> Record Voice
        </Link>
        <FilePickButton kind="Audio" onError={setError}><Upload width={14} height={14} /> Upload Audio</FilePickButton>
        <FilePickButton kind="Photo" onError={setError}><Camera width={14} height={14} /> Attach Photos</FilePickButton>
        <FilePickButton kind="Video" onError={setError}><Video width={14} height={14} /> Attach Video</FilePickButton>
      </div>
      {error && <p role="alert" className="mt-2 text-[12px] text-red-700">{error}</p>}
    </div>
  );
}
