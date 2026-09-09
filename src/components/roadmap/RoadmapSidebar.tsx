"use client";

import { useMemo, useState } from "react";
import type { RoadmapData, Problem } from "@/lib/roadmap/schema";
import type { RoadmapProgress } from "@/lib/roadmap/progress";
import { CalendarStreak } from "@/components/roadmap/CalendarStreak";
import { ProblemModal } from "@/components/roadmap/ProblemModal";
import type { RoadmapResources, RoadmapResource } from "@/lib/roadmap/resources";

function clamp01(x: number) {
  return Math.max(0, Math.min(1, x));
}

function ProgressRing({ solved, total }: { solved: number; total: number }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const p = total <= 0 ? 0 : clamp01(solved / total);
  const dash = c * p;
  const gap = c - dash;

  return (
    <div className="relative h-[96px] w-[96px]">
      <svg width="96" height="96" viewBox="0 0 96 96" className="block">
        <circle cx="48" cy="48" r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" />
        <circle
          cx="48"
          cy="48"
          r={r}
          stroke="rgba(110,231,183,0.7)"
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${gap}`}
          transform="rotate(-90 48 48)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-[18px] font-semibold text-white/85">{solved}</div>
        <div className="text-[11px] font-semibold text-white/40">/ {total}</div>
      </div>
    </div>
  );
}

function diffPill(diff: Problem["difficulty"]) {
  const base = "rounded-full border px-2 py-0.5 text-[10px] font-semibold";
  if (diff === "Easy") return `${base} border-emerald-300/20 bg-emerald-300/10 text-emerald-100/90`;
  if (diff === "Medium") return `${base} border-amber-300/20 bg-amber-300/10 text-amber-100/90`;
  return `${base} border-rose-300/20 bg-rose-300/10 text-rose-100/90`;
}

export function RoadmapSidebar({
  data,
  selectedCategoryId,
  locked,
  prereqCategoryIds,
  progress,
  onToggleSolved,
  onSetNote,
  resources,
}: {
  data: RoadmapData;
  selectedCategoryId: string;
  locked: boolean;
  prereqCategoryIds: string[];
  progress: RoadmapProgress;
  onToggleSolved: (problemId: string) => void;
  onSetNote: (problemId: string, note: string) => void;
  resources?: RoadmapResources | null;
}) {
  const solvedSet = useMemo(() => new Set(progress.solved_problem_ids), [progress.solved_problem_ids]);

  const resourcesForCat = useMemo(() => {
    const all = resources?.resources ?? [];
    return all.filter((r) => r.category_id === selectedCategoryId);
  }, [resources, selectedCategoryId]);

  const sources = resources?.sources ?? [];

  const videos = resourcesForCat.filter((r) => r.kind === "video").slice(0, 4);
  const docs = resourcesForCat.filter((r) => r.kind === "docs").slice(0, 2);
  const courses = resourcesForCat.filter((r) => r.kind === "course").slice(0, 1);
  const articles = resourcesForCat.filter((r) => r.kind === "article").slice(0, 2);
  const problemSets = resourcesForCat.filter((r) => r.kind === "problem_set").slice(0, 2);

  function kindPill(kind: RoadmapResource["kind"]) {
    const base = "rounded-full border px-2 py-0.5 text-[10px] font-semibold";
    if (kind === "video") return `${base} border-cyan-300/20 bg-cyan-300/10 text-cyan-100/90`;
    if (kind === "docs") return `${base} border-emerald-300/20 bg-emerald-300/10 text-emerald-100/90`;
    if (kind === "course") return `${base} border-amber-300/20 bg-amber-300/10 text-amber-100/90`;
    if (kind === "problem_set") return `${base} border-rose-300/20 bg-rose-300/10 text-rose-100/90`;
    return `${base} border-white/10 bg-white/5 text-white/60`;
  }

  const problemsInCat = useMemo(() => {
    return data.problems
      .filter((p) => p.category_id === selectedCategoryId)
      .slice()
      .sort((a, b) => {
        const order = (d: Problem["difficulty"]) => (d === "Easy" ? 0 : d === "Medium" ? 1 : 2);
        return order(a.difficulty) - order(b.difficulty) || a.title.localeCompare(b.title);
      });
  }, [data.problems, selectedCategoryId]);

  const [selectedProblemByCategory, setSelectedProblemByCategory] = useState<Record<string, string>>({});
  const selectedProblemId = useMemo(() => {
    const preferred = selectedProblemByCategory[selectedCategoryId];
    if (preferred && problemsInCat.some((p) => p.id === preferred)) return preferred;
    return problemsInCat[0]?.id ?? "";
  }, [problemsInCat, selectedCategoryId, selectedProblemByCategory]);
  const selectedProblem = useMemo(
    () => data.problems.find((p) => p.id === selectedProblemId) ?? null,
    [data.problems, selectedProblemId],
  );

  const [modalOpen, setModalOpen] = useState(false);

  const totalSolved = progress.solved_problem_ids.length;
  const totalProblems = data.problems.length;

  const diffCounts = useMemo(() => {
    const total = { Easy: 0, Medium: 0, Hard: 0 };
    const solved = { Easy: 0, Medium: 0, Hard: 0 };
    for (const p of data.problems) {
      total[p.difficulty] += 1;
      if (solvedSet.has(p.id)) solved[p.difficulty] += 1;
    }
    return { total, solved };
  }, [data.problems, solvedSet]);

  const catName = data.roadmap.categories.find((c) => c.id === selectedCategoryId)?.name ?? selectedCategoryId;
  const prereqNames = prereqCategoryIds
    .map((id) => data.roadmap.categories.find((c) => c.id === id)?.name ?? id)
    .slice()
    .sort();

  return (
    <aside className="w-full shrink-0 lg:h-dvh lg:w-[380px] lg:overflow-y-auto border-l border-white/10 bg-black/15 p-4 backdrop-blur">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="truncate text-[12px] font-semibold tracking-wide text-white/50">Overall</div>
            <div className="mt-1 truncate text-[14px] font-semibold text-white/85">Progress</div>
            <div className="mt-1 text-[12px] text-white/45">
              Easy {diffCounts.solved.Easy}/{diffCounts.total.Easy} · Med {diffCounts.solved.Medium}/
              {diffCounts.total.Medium} · Hard {diffCounts.solved.Hard}/{diffCounts.total.Hard}
            </div>
          </div>
          <ProgressRing solved={totalSolved} total={totalProblems} />
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-[12px] font-semibold tracking-wide text-white/50">Category</div>
            <div className="mt-1 truncate text-[14px] font-semibold text-white/85">{catName}</div>
            {locked ? (
              <div className="mt-1 text-[12px] text-white/45">
                Locked. Complete prerequisites first.
                {prereqNames.length ? ` (${prereqNames.join(", ")})` : ""}
              </div>
            ) : prereqNames.length ? (
              <div className="mt-1 text-[12px] text-white/45">Prereqs: {prereqNames.join(", ")}</div>
            ) : (
              <div className="mt-1 text-[12px] text-white/45">No prerequisites.</div>
            )}
          </div>
          <div
            className={[
              "shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold",
              locked ? "border-white/10 bg-black/10 text-white/40" : "border-white/15 bg-black/10 text-white/70",
            ].join(" ")}
          >
            {problemsInCat.filter((p) => solvedSet.has(p.id)).length}/{problemsInCat.length} solved
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-white/10 bg-black/10 p-3">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">Resources</div>
          {locked ? (
            <div className="mt-1 text-[12px] text-white/45">Complete prerequisites to unlock this section.</div>
          ) : resourcesForCat.length ? (
            <div className="mt-3 space-y-3">
              {videos.length ? (
                <div>
                  <div className="text-[11px] font-semibold text-white/45">Best videos</div>
                  <div className="mt-2 space-y-2">
                    {videos.map((r) => (
                      <a
                        key={r.id}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] text-white/70 hover:bg-black/15"
                        title={r.url}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{r.title}</div>
                            {r.provider || typeof r.minutes === "number" ? (
                              <div className="mt-0.5 text-[11px] font-semibold text-white/35">
                                {[r.provider, typeof r.minutes === "number" ? `${Math.round(r.minutes)} min` : ""]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </div>
                            ) : null}
                            <div className="mt-0.5 text-[11px] text-white/45">{r.why}</div>
                          </div>
                          <span className={kindPill(r.kind)}>{r.kind}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              {(docs.length || articles.length) ? (
                <div>
                  <div className="text-[11px] font-semibold text-white/45">Read</div>
                  <div className="mt-2 space-y-2">
                    {[...docs, ...articles].slice(0, 4).map((r) => (
                      <a
                        key={r.id}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] text-white/70 hover:bg-black/15"
                        title={r.url}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{r.title}</div>
                            {r.provider || typeof r.minutes === "number" ? (
                              <div className="mt-0.5 text-[11px] font-semibold text-white/35">
                                {[r.provider, typeof r.minutes === "number" ? `${Math.round(r.minutes)} min` : ""]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </div>
                            ) : null}
                            <div className="mt-0.5 text-[11px] text-white/45">{r.why}</div>
                          </div>
                          <span className={kindPill(r.kind)}>{r.kind}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              {courses.length ? (
                <div>
                  <div className="text-[11px] font-semibold text-white/45">Course / playlist</div>
                  <div className="mt-2 space-y-2">
                    {courses.map((r) => (
                      <a
                        key={r.id}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] text-white/70 hover:bg-black/15"
                        title={r.url}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{r.title}</div>
                            {r.provider || typeof r.minutes === "number" ? (
                              <div className="mt-0.5 text-[11px] font-semibold text-white/35">
                                {[r.provider, typeof r.minutes === "number" ? `${Math.round(r.minutes)} min` : ""]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </div>
                            ) : null}
                            <div className="mt-0.5 text-[11px] text-white/45">{r.why}</div>
                          </div>
                          <span className={kindPill(r.kind)}>{r.kind}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              {problemSets.length ? (
                <div>
                  <div className="text-[11px] font-semibold text-white/45">Practice set</div>
                  <div className="mt-2 space-y-2">
                    {problemSets.map((r) => (
                      <a
                        key={r.id}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] text-white/70 hover:bg-black/15"
                        title={r.url}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{r.title}</div>
                            {r.provider || typeof r.minutes === "number" ? (
                              <div className="mt-0.5 text-[11px] font-semibold text-white/35">
                                {[r.provider, typeof r.minutes === "number" ? `${Math.round(r.minutes)} min` : ""]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </div>
                            ) : null}
                            <div className="mt-0.5 text-[11px] text-white/45">{r.why}</div>
                          </div>
                          <span className={kindPill(r.kind)}>{r.kind}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="mt-1 text-[12px] text-white/45">No curated resources for this node yet.</div>
          )}
        </div>

        <div className="mt-4 overflow-auto pr-1">
          <div className="space-y-2">
            {problemsInCat.length ? (
              problemsInCat.map((p) => {
                const solved = solvedSet.has(p.id);
                const active = p.id === selectedProblemId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={[
                      "w-full rounded-xl border px-3 py-2 text-left transition",
                      active ? "border-white/20 bg-white/6" : "border-white/10 bg-black/10 hover:bg-black/15",
                    ].join(" ")}
                    onClick={() => {
                      setSelectedProblemByCategory((prev) => ({ ...prev, [selectedCategoryId]: p.id }));
                      setModalOpen(true);
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-semibold text-white/80">{p.title}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2">
                          <span className={diffPill(p.difficulty)}>{p.difficulty}</span>
                          {p.skills?.slice(0, 2)?.map((s) => (
                            <span
                              key={s}
                              className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-white/45"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                      <label className="mt-0.5 inline-flex shrink-0 items-center gap-2 text-[11px] font-semibold text-white/45">
                        <input
                          type="checkbox"
                          checked={solved}
                          disabled={locked}
                          onChange={() => onToggleSolved(p.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="h-4 w-4 accent-emerald-300"
                          title={locked ? "Locked: complete prerequisites first" : "Mark solved"}
                        />
                        {solved ? "Solved" : "Todo"}
                      </label>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <div className="truncate text-[11px] font-semibold text-white/35">
                        {p.prompt.length > 60 ? `${p.prompt.slice(0, 60)}…` : p.prompt}
                      </div>
                      <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-white/55">
                        Open
                      </span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="rounded-xl border border-white/10 bg-black/10 p-3 text-[12px] text-white/45">
                No problems in this category yet.
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12px] font-semibold text-white/75 hover:bg-white/8 disabled:opacity-50"
            disabled={!selectedProblem}
            onClick={() => setModalOpen(true)}
            title={!selectedProblem ? "Select a problem first" : "Open problem"}
          >
            Open selected problem
          </button>
          {selectedProblem ? (
            <div className="min-w-0 truncate text-[11px] font-semibold text-white/40">{selectedProblem.title}</div>
          ) : (
            <div className="text-[11px] font-semibold text-white/30">No problem selected</div>
          )}
        </div>
      </div>

      <div className="mt-4">
        <CalendarStreak solvedByDate={progress.solved_by_date} />
      </div>

      {sources.length ? (
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">Sources used</div>
          <div className="mt-1 text-[12px] text-white/45">
            Links the generator consulted during research. Treat as starting points, not gospel.
          </div>
          <div className="mt-3 space-y-2">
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
              </a>
            ))}
          </div>
          {sources.length > 12 ? (
            <div className="mt-3 text-[11px] font-semibold text-white/35">+ {sources.length - 12} more</div>
          ) : null}
        </div>
      ) : null}

      <ProblemModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        data={data}
        problem={selectedProblem}
        solved={selectedProblem ? solvedSet.has(selectedProblem.id) : false}
        locked={locked}
        note={selectedProblem ? progress.notes_by_problem[selectedProblem.id] ?? "" : ""}
        onToggleSolved={() => {
          if (!selectedProblem) return;
          onToggleSolved(selectedProblem.id);
        }}
        onSetNote={(note) => {
          if (!selectedProblem) return;
          onSetNote(selectedProblem.id, note);
        }}
        problemResources={
          selectedProblem
            ? (resources?.resources ?? []).filter((r) => r.problem_id === selectedProblem.id)
            : []
        }
      />
    </aside>
  );
}
