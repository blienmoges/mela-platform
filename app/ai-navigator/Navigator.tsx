"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChatPlus, Mic, Send, Sparkle } from "@/components/icons";
import { answer, isAmharic, suggested, topics, type KbLink } from "@/lib/knowledge";
import { api } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

/** Show **bold** from AI replies as bold text; everything else stays plain (no HTML is injected). */
function renderBold(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part.replace(/^\* /gm, "• "),
  );
}

type ChatReply = {
  reply: string;
  source: "ai" | "knowledge_base" | "directory";
  urgent_safety: unknown | null;
  suggested_institutions: { id: string; name: string }[];
};

type Msg = { id: number; role: "user" | "ai"; text: string; links?: KbLink[]; note?: string; source?: ChatReply["source"] | "local" };

export function Navigator() {
  const { lang } = useLanguage();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [micNote, setMicNote] = useState(false);
  const nextId = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);

  // Braces matter: in current Chrome scrollIntoView returns a Promise, and React
  // would treat a returned value as the effect's cleanup function and crash.
  useEffect(() => {
    if (messages.length) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, thinking]);

  const ask = (text: string) => {
    const q = text.trim();
    if (!q || thinking) return;
    setInput("");
    setMicNote(false);
    setMessages((m) => [...m, { id: nextId.current++, role: "user", text: q }]);
    setThinking(true);
    const history = [...messages, { role: "user" as const, text: q }]
      .slice(-20)
      .map((m) => ({ role: m.role === "ai" ? "assistant" : "user", content: m.text }));
    const fallback = () => {
      const a = answer(q);
      return { text: a.answer, links: a.links, source: "local" as const };
    };
    api<ChatReply>("/navigator/chat", { json: { messages: history, language: lang === "am" || isAmharic(q) ? "am" : "en" } })
      .then((r) => {
        const links: KbLink[] = r.suggested_institutions.map((i) => ({ label: i.name, href: `/support/${i.id}` }));
        if (r.urgent_safety) links.unshift({ label: "Urgent safety information", href: "/safety" });
        links.push({ label: "Request assistance", href: "/support" });
        return { text: r.reply, links, source: r.source };
      })
      .catch(fallback)
      .then((a) => {
        setMessages((m) => [...m, { id: nextId.current++, role: "ai", text: a.text, links: a.links, source: a.source }]);
        setThinking(false);
      });
  };

  const reset = () => {
    setMessages([]);
    setThinking(false);
    setInput("");
    setMicNote(false);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <aside className="flex flex-col rounded-2xl border border-lilac-200 bg-white p-5 lg:min-h-[640px]">
        <button onClick={reset} className="flex w-full items-center justify-center gap-2 rounded-md bg-plum-800 py-2.5 text-[13px] font-medium text-white hover:bg-plum-900">
          <ChatPlus width={15} height={15} /> New Conversation
        </button>
        <p className="mt-5 text-[11px] font-medium uppercase tracking-wide text-muted">Browse topics</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {topics.map((t) => (
            <button key={t.label} onClick={() => ask(t.question)} className="rounded-full bg-lilac-200 px-3 py-1 text-[11px] font-medium text-plum-900 hover:bg-lilac-300">
              {t.label}
            </button>
          ))}
        </div>
        <div className="mt-auto rounded-xl border border-lilac-200 bg-lilac-50 p-4 pt-3">
          <p className="text-[11px] font-medium text-plum-800">Privacy &amp; AI Scope</p>
          <p className="mt-1 text-[12px] leading-relaxed text-ink/80">
            Mela AI retrieves reviewed public resources. It does not access confidential reports or attachments,
            and is not a counsellor, lawyer, or doctor.
          </p>
        </div>
      </aside>

      <section className="flex min-h-[640px] flex-col rounded-2xl border border-lilac-200 bg-white p-6 md:p-8">
        <div className="flex-1" aria-live="polite">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col">
              <div className="mx-auto mt-8 max-w-lg text-center">
                <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-lilac-200 text-plum-800">
                  <Sparkle width={18} height={18} />
                </span>
                <h1 className="mt-4 text-2xl font-bold tracking-tight">Let&apos;s explore your options.</h1>
                <p className="mt-3 text-[14px] leading-relaxed text-muted">
                  Ask about support services, general legal rights, or how referrals work in English or Amharic.
                  You do not need to share your name or personal details.
                </p>
              </div>
              <div className="mt-auto grid gap-2.5 pt-10 sm:grid-cols-2">
                {suggested.map((s) => (
                  <button key={s} onClick={() => ask(s)} className="flex items-center justify-between gap-3 rounded-xl border border-lilac-200 bg-lilac-50 px-4 py-3.5 text-left text-[13px] hover:border-plum-600">
                    {s} <ArrowRight width={14} height={14} className="shrink-0 text-plum-800" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <ol className="space-y-4">
              {messages.map((m) => (
                <li key={m.id} className={m.role === "user" ? "flex justify-end" : "flex"}>
                  <div className={m.role === "user" ? "max-w-[80%] rounded-2xl rounded-br-sm bg-plum-800 px-4 py-2.5 text-[14px] text-white" : "max-w-[85%] rounded-2xl rounded-bl-sm border border-lilac-200 bg-lilac-50 px-4 py-3 text-[14px] leading-relaxed"}>
                    {m.note && <p className="mb-2 rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">{m.note}</p>}
                    <span className="whitespace-pre-line">{m.role === "ai" ? renderBold(m.text) : m.text}</span>
                    {m.links && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {m.links.map((l) => (
                          <Link key={l.href + l.label} href={l.href} className="inline-flex items-center gap-1 rounded-full border border-lilac-300 bg-white px-3 py-1 text-[12px] font-medium text-plum-800 hover:border-plum-600">
                            {l.label} <ArrowRight width={11} height={11} />
                          </Link>
                        ))}
                      </div>
                    )}
                    {m.role === "ai" && <p className="mt-2 text-[10px] text-muted">{m.source === "ai" ? "Mela AI, grounded in the verified directory and reviewed guides" : "From Mela\u2019s reviewed knowledge base"} • General information, not professional advice • Not saved</p>}
                  </div>
                </li>
              ))}
              {thinking && (
                <li className="flex"><span className="rounded-2xl border border-lilac-200 bg-lilac-50 px-4 py-2.5 text-[13px] text-muted">Mela is looking this up…</span></li>
              )}
            </ol>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="mt-6 border-t border-lilac-200 pt-4">
          <div className="flex gap-2">
            <label className="sr-only" htmlFor="ask">Your question</label>
            <input id="ask" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a general question in English or Amharic..." className="min-w-0 flex-1 rounded-md border border-lilac-200 bg-lilac-50 px-4 py-2.5 text-[14px] focus:border-plum-600 focus:outline-none" />
            <button type="button" onClick={() => setMicNote((v) => !v)} aria-label="Voice input" className="grid w-10 place-items-center rounded-md bg-lilac-200 text-plum-800 hover:bg-lilac-300">
              <Mic width={16} height={16} />
            </button>
            <button type="submit" disabled={!input.trim() || thinking} className="inline-flex items-center gap-2 rounded-md bg-plum-800 px-5 text-[13px] font-medium text-white hover:bg-plum-900 disabled:opacity-60">
              Send <Send width={14} height={14} />
            </button>
          </div>
          {micNote && <p className="mt-2 text-[12px] text-plum-800">Voice input is coming soon. Mela never turns on your microphone automatically.</p>}
          <p className="mt-2 text-[11px] text-muted">Avoid sharing names or private identifiers. Conversations are not saved, and personal details are removed before AI processing.</p>
        </form>
      </section>
    </div>
  );
}
