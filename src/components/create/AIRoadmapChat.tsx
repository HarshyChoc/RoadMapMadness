"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { RoadmapData } from "@/lib/roadmap/schema";
import { saveRoadmapToLocal, type RoadmapMeta } from "@/lib/roadmap/storage";
import { saveRoadmapResourcesLocal } from "@/lib/roadmap/resources";
import type { RoadmapResources } from "@/lib/roadmap/resources";
import { saveRoadmapTraceLocal, type RoadmapAgentTrace } from "@/lib/roadmap/trace";
import { GEMINI_RESEARCH_MODELS } from "@/lib/ai/researchModels";
import {
  clearDraftChat,
  loadDraftChat,
  loadRoadmapChat,
  saveDraftChat,
  saveRoadmapChat,
  type ChatMessage,
} from "@/lib/chat/storage";

type Source = { url: string; title?: string; why?: string };

type GenerateRequest = {
  messages: { role: "user" | "assistant"; content: string }[];
  prefs?: {
    timeframe?: string;
    hoursPerWeek?: number;
    experienceLevel?: string;
    goalProjects?: string[];
    researchModel?: (typeof GEMINI_RESEARCH_MODELS)[number];
  };
};

type GenerateResponse =
  | { kind: "questions"; questions: string[]; trace?: { topic_summary: string; constraints: RoadmapAgentTrace["constraints"] } }
  | {
      kind: "roadmap";
      roadmap: RoadmapData;
      resources: RoadmapResources;
      trace: RoadmapAgentTrace;
    };

function readErrorMessage(json: unknown): string | null {
  if (!json || typeof json !== "object") return null;
  const o = json as Record<string, unknown>;
  const err = o.error;
  if (typeof err === "string") return err;
  if (err && typeof err === "object") {
    const eo = err as Record<string, unknown>;
    if (typeof eo.message === "string") return eo.message;
  }
  return null;
}

function bubble(role: ChatMessage["role"]) {
  const base = "max-w-[740px] rounded-2xl border px-4 py-3 text-[13px] leading-6";
  if (role === "user") return `${base} border-emerald-300/20 bg-emerald-300/10 text-emerald-100/90`;
  return `${base} border-white/10 bg-white/5 text-white/80`;
}

function pill() {
  return "rounded-full border border-white/10 bg-black/10 px-2 py-0.5 text-[10px] font-semibold text-white/55";
}

function Accordion({
  title,
  children,
  defaultOpen,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="rounded-xl border border-white/10 bg-black/10">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[12px] font-semibold text-white/70 hover:bg-black/15"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="truncate">{title}</span>
        <span className="shrink-0 text-[11px] font-semibold text-white/35">{open ? "Hide" : "Show"}</span>
      </button>
      {open ? <div className="border-t border-white/10 px-3 py-3 text-[12px] text-white/65">{children}</div> : null}
    </div>
  );
}

function AgentDetails({ trace, sources }: { trace?: RoadmapAgentTrace; sources?: Source[] }) {
  if (!trace && !(sources && sources.length)) return null;
  return (
    <div className="mt-3 space-y-2">
      {trace ? (
        <Accordion title="Agent details (safe summary)">
          <div className="space-y-3">
            <div>
              <div className={pill()}>Topic</div>
              <div className="mt-1">{trace.topic_summary}</div>
            </div>
            <div>
              <div className={pill()}>Constraints</div>
              <pre className="mt-1 overflow-auto rounded-lg border border-white/10 bg-black/10 p-2 text-[11px] text-white/60">
                {JSON.stringify(trace.constraints, null, 2)}
              </pre>
            </div>
            {trace.research_queries?.length ? (
              <div>
                <div className={pill()}>Search queries</div>
                <ul className="mt-1 list-disc pl-5">
                  {trace.research_queries.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {trace.plan_stats ? (
              <div>
                <div className={pill()}>Plan stats</div>
                <div className="mt-1 text-white/60">
                  {trace.plan_stats.nodes} nodes · {trace.plan_stats.resources} resources · {trace.plan_stats.problems} problems
                </div>
              </div>
            ) : null}
            <div>
              <div className={pill()}>Repairs</div>
              <div className="mt-1 text-white/60">{trace.repairs} validation repair attempt(s)</div>
            </div>
            {trace.token_usage ? (
              <div>
                <div className={pill()}>Token usage</div>
                <div className="mt-1 text-white/60">
                  Input {trace.token_usage.input_tokens.toLocaleString()} · Output{" "}
                  {trace.token_usage.output_tokens.toLocaleString()} · Total {trace.token_usage.total_tokens.toLocaleString()}
                </div>
              </div>
            ) : null}
            {trace.models_used?.length ? (
              <div>
                <div className={pill()}>Models used</div>
                <ul className="mt-1 list-disc pl-5">
                  {trace.models_used.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {trace.model_usage?.length ? (
              <div>
                <div className={pill()}>Per-model usage</div>
                <div className="mt-1 space-y-1 text-white/60">
                  {trace.model_usage.map((m) => (
                    <div key={`${m.provider}:${m.model}`}>
                      {m.provider}:{m.model} · {m.calls} call(s) · in {m.input_tokens.toLocaleString()} · out{" "}
                      {m.output_tokens.toLocaleString()} · total {m.total_tokens.toLocaleString()}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </Accordion>
      ) : null}

      {sources && sources.length ? (
        <Accordion title={`Sources (${sources.length})`} defaultOpen={false}>
          <div className="space-y-2">
            {sources.slice(0, 12).map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="block rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] text-white/70 hover:bg-black/15"
                title={s.url}
              >
                <div className="truncate font-semibold">{s.title?.trim() ? s.title : s.url}</div>
                {s.why?.trim() ? <div className="mt-0.5 text-[11px] text-white/45">{s.why}</div> : null}
              </a>
            ))}
          </div>
        </Accordion>
      ) : null}
    </div>
  );
}

export function AIRoadmapChat({
  threadId,
  onRoadmapCreated,
  onOpenSchema,
}: {
  threadId: string; // "draft" or roadmapId
  onRoadmapCreated: (meta: RoadmapMeta) => void;
  onOpenSchema: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [researchModel, setResearchModel] = useState<(typeof GEMINI_RESEARCH_MODELS)[number]>(GEMINI_RESEARCH_MODELS[0]);

  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setMessages(threadId === "draft" ? loadDraftChat() : loadRoadmapChat(threadId));
      setLoaded(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [threadId]);

  useEffect(() => {
    // Never replace a saved conversation with the empty initial render.
    if (!loaded) return;
    if (threadId === "draft") saveDraftChat(messages);
    else saveRoadmapChat(threadId, messages);
  }, [threadId, messages, loaded]);

  useEffect(() => {
    // Scroll to bottom on new messages.
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const prefs = useMemo(() => {
    return { researchModel } as GenerateRequest["prefs"];
  }, [researchModel]);

  async function callGenerate(req: GenerateRequest): Promise<GenerateResponse> {
    const res = await fetch("/api/roadmaps/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(req),
    });
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = readErrorMessage(json);
      throw new Error(msg || res.statusText || `Request failed: ${res.status}`);
    }
    return json as GenerateResponse;
  }

  async function onSend() {
    const text = input.trim();
    if (!text || busy) return;
    setError(null);
    setBusy(true);

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");

    try {
      const resp = await callGenerate({
        messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        prefs,
      });

      if (resp.kind === "questions") {
        const q = resp.questions?.filter(Boolean) ?? [];
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: q.length ? `A few quick questions:\n${q.map((x) => `- ${x}`).join("\n")}` : "What do you want to learn?",
            meta: { kind: "questions", trace: resp.trace },
          },
        ]);
        return;
      }

      const meta = saveRoadmapToLocal(resp.roadmap);
      saveRoadmapResourcesLocal(meta.id, { ...resp.resources, roadmap_id: meta.id });
      saveRoadmapTraceLocal(meta.id, resp.trace);

      // Persist this conversation under the roadmap id and select it via callback.
      const assistantMsg: ChatMessage = {
        role: "assistant",
        content:
          `Created a roadmap: ${meta.title}\n` +
          `Use the “Open roadmap” button (top-right) to view the map.\n` +
          `You can keep chatting here to iterate and create another one.`,
        meta: { kind: "roadmap", roadmap_id: meta.id, trace: resp.trace, sources: resp.resources?.sources ?? [] },
      };

      const fullThread = [...nextMessages, assistantMsg];
      saveRoadmapChat(meta.id, fullThread);
      clearDraftChat();
      onRoadmapCreated(meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/10 bg-white/5">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="min-w-0">
          <div className="truncate text-[12px] font-semibold tracking-wide text-white/50">Chat</div>
          <div className="mt-0.5 truncate text-[13px] font-semibold text-white/80">
            {threadId === "draft" ? "Describe what you want to learn" : "This roadmap’s conversation"}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] font-semibold text-white/70 hover:bg-black/15"
            onClick={onOpenSchema}
          >
            Schema
          </button>
          <button
            type="button"
            className="rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] font-semibold text-white/70 hover:bg-black/15 disabled:opacity-50"
            disabled={busy || messages.length === 0}
            onClick={() => {
              setMessages([]);
              setError(null);
              if (threadId === "draft") clearDraftChat();
            }}
            title="Reset chat"
          >
            Reset
          </button>
        </div>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length ? (
          messages.map((m, idx) => (
            <div
              key={idx}
              className={["flex", m.role === "user" ? "justify-end" : "justify-start"].join(" ")}
            >
              <div className={bubble(m.role)}>
                <div className="text-[10px] font-semibold tracking-wide text-white/40">
                  {m.role === "user" ? "You" : "AI"}
                </div>
                <div className="mt-1 whitespace-pre-wrap">{m.content}</div>
                {m.role === "assistant" ? (
                  <AgentDetails
                    trace={(m.meta?.trace as RoadmapAgentTrace | undefined) ?? undefined}
                    sources={(m.meta?.sources as Source[] | undefined) ?? undefined}
                  />
                ) : null}
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-white/10 bg-black/10 p-4 text-[13px] leading-6 text-white/55">
            Start with: “I want to learn linear algebra for machine learning in 8 weeks. I can do 6 hours/week.”
          </div>
        )}

        {busy ? (
          <div className="flex justify-start">
            <div className="max-w-[740px] rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-[13px] text-white/60">
              Researching sources and generating a roadmap…
            </div>
          </div>
        ) : null}
      </div>

      <div className="border-t border-white/10 px-4 py-3">
        <div className="flex items-end gap-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message calcGrind…"
            className="min-h-12 flex-1 resize-none rounded-2xl border border-white/10 bg-black/10 px-3 py-3 text-[13px] text-white/75 outline-none placeholder:text-white/30 focus:border-white/20"
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") onSend();
            }}
          />
          <button
            type="button"
            className="shrink-0 rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-[12px] font-semibold text-emerald-100/90 hover:bg-emerald-300/15 disabled:opacity-50"
            disabled={busy || input.trim().length === 0}
            onClick={onSend}
          >
            {busy ? "Thinking…" : "Send"}
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="text-[12px] text-white/45">{error ? `Error: ${error}` : " "}</div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-[11px] font-semibold text-white/40">
              <span>Research model</span>
              <select
                value={researchModel}
                onChange={(e) => setResearchModel(e.target.value as (typeof GEMINI_RESEARCH_MODELS)[number])}
                disabled={busy}
                className="rounded-lg border border-white/10 bg-black/20 px-2 py-1 text-[11px] text-white/75 outline-none"
              >
                {GEMINI_RESEARCH_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <div className="text-[11px] font-semibold text-white/35">Send: Ctrl+Enter</div>
          </div>
        </div>
      </div>
    </div>
  );
}
