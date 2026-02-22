"use client";

import { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { MathyText } from "@/components/roadmap/MathyText";
import type { Problem, RoadmapData } from "@/lib/roadmap/schema";
import type { RoadmapResource } from "@/lib/roadmap/resources";

export function ProblemModal({
  open,
  onClose,
  data,
  problem,
  solved,
  locked,
  note,
  onToggleSolved,
  onSetNote,
  problemResources,
}: {
  open: boolean;
  onClose: () => void;
  data: RoadmapData;
  problem: Problem | null;
  solved: boolean;
  locked: boolean;
  note: string;
  onToggleSolved: () => void;
  onSetNote: (note: string) => void;
  problemResources?: RoadmapResource[];
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Prevent background scroll while the modal is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const prereqTitles = useMemo(() => {
    if (!problem) return [];
    return (problem.prereq_problem_ids ?? [])
      .map((id) => data.problems.find((p) => p.id === id)?.title ?? id)
      .slice(0, 6);
  }, [data.problems, problem]);

  if (!open || !problem) return null;
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center px-4 py-8"
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close dialog"
      />

      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-white/12 bg-[#070b12]/95 shadow-[0_30px_120px_-40px_rgba(0,0,0,0.95)]">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold tracking-wide text-white/45">Problem</div>
            <div className="mt-1 truncate text-[16px] font-semibold text-white/88">{problem.title}</div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-white/45">
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5">{problem.difficulty}</span>
              {problem.skills?.slice(0, 5)?.map((s) => (
                <span key={s} className="rounded-full border border-white/10 bg-black/10 px-2 py-0.5">
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-white/55">
              <input
                type="checkbox"
                checked={solved}
                disabled={locked}
                onChange={onToggleSolved}
                className="h-4 w-4 accent-emerald-300"
                title={locked ? "Locked: complete prerequisites first" : "Mark solved"}
              />
              {solved ? "Solved" : "Todo"}
            </label>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] font-semibold text-white/70 hover:bg-black/15"
            >
              Close
            </button>
          </div>
        </div>

        <div className="max-h-[75vh] overflow-auto px-5 py-5">
          <div className="space-y-5">
            <section>
              <div className="text-[10px] font-semibold tracking-wide text-white/40">Prompt</div>
              <div className="mt-2 text-[13px] text-white/75">
                <MathyText text={problem.prompt} />
              </div>
            </section>

            {problem.how_to_steps?.length ? (
              <section>
                <div className="text-[10px] font-semibold tracking-wide text-emerald-300/70">How to solve this</div>
                <ol className="mt-2 list-decimal space-y-2 pl-5 text-[13px] text-white/75">
                  {problem.how_to_steps.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      <MathyText text={step} />
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            {problemResources?.length ? (
              <section>
                <div className="text-[10px] font-semibold tracking-wide text-cyan-300/70">Resources for this problem</div>
                <div className="mt-2 space-y-2">
                  {problemResources.slice(0, 4).map((r) => (
                    <a
                      key={r.id}
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-start gap-2 rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] text-white/70 hover:bg-black/15"
                      title={r.url}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{r.title}</div>
                        <div className="mt-0.5 text-[11px] text-white/45">{r.why}</div>
                      </div>
                      <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-white/50">
                        {r.kind}
                      </span>
                    </a>
                  ))}
                </div>
              </section>
            ) : null}

            {problem.why_this_matters ? (
              <section>
                <div className="text-[10px] font-semibold tracking-wide text-white/40">Why this matters</div>
                <div className="mt-2 text-[13px] text-white/65">
                  <MathyText text={problem.why_this_matters} />
                </div>
              </section>
            ) : null}

            {problem.answer_format ? (
              <section>
                <div className="text-[10px] font-semibold tracking-wide text-white/40">Answer format</div>
                <div className="mt-2 text-[13px] text-white/65">
                  <MathyText text={problem.answer_format} />
                </div>
              </section>
            ) : null}

            {prereqTitles.length ? (
              <section>
                <div className="text-[10px] font-semibold tracking-wide text-white/40">Prerequisites</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {prereqTitles.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-white/55"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </section>
            ) : null}

            {problem.common_mistakes?.length ? (
              <section>
                <div className="text-[10px] font-semibold tracking-wide text-white/40">Common mistakes</div>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-white/65">
                  {problem.common_mistakes.slice(0, 8).map((m) => (
                    <li key={m}>
                      <MathyText text={m} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section>
              <div className="text-[10px] font-semibold tracking-wide text-white/40">Notes</div>
              <textarea
                className="mt-2 h-28 w-full resize-none rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[13px] text-white/80 outline-none placeholder:text-white/30 focus:border-white/20"
                placeholder="Your notes for this problem..."
                value={note}
                onChange={(e) => onSetNote(e.target.value)}
              />
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
