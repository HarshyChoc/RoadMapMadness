import type { Difficulty, Problem, RoadmapData } from "@/lib/roadmap/schema";

export type RoadmapProgress = {
  solved_problem_ids: string[];
  solved_by_date: Record<string, string[]>; // YYYY-MM-DD -> problem ids
  notes_by_problem: Record<string, string>;
};

export function emptyProgress(): RoadmapProgress {
  return { solved_problem_ids: [], solved_by_date: {}, notes_by_problem: {} };
}

export function isoDateLocal(d = new Date()) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function toggleSolved(
  progress: RoadmapProgress,
  problemId: string,
  solvedAt: string = isoDateLocal(),
): RoadmapProgress {
  const solved = new Set(progress.solved_problem_ids);
  const solvedByDate: Record<string, string[]> = { ...progress.solved_by_date };

  if (solved.has(problemId)) {
    solved.delete(problemId);
    // Remove from any date buckets.
    for (const [date, ids] of Object.entries(solvedByDate)) {
      const next = ids.filter((x) => x !== problemId);
      if (next.length) solvedByDate[date] = next;
      else delete solvedByDate[date];
    }
  } else {
    solved.add(problemId);
    const cur = solvedByDate[solvedAt] ?? [];
    if (!cur.includes(problemId)) solvedByDate[solvedAt] = [...cur, problemId];
  }

  return { ...progress, solved_problem_ids: [...solved], solved_by_date: solvedByDate };
}

export function countSolvedByDifficulty(
  problems: Problem[],
  solvedIds: Set<string>,
): Record<Difficulty, number> {
  const out: Record<Difficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
  for (const p of problems) if (solvedIds.has(p.id)) out[p.difficulty] += 1;
  return out;
}

export function categoryStats(data: RoadmapData, solvedIds: Set<string>) {
  const byCat = new Map<string, { total: number; solved: number }>();
  for (const c of data.roadmap.categories) byCat.set(c.id, { total: 0, solved: 0 });

  for (const p of data.problems) {
    const cur = byCat.get(p.category_id);
    if (!cur) continue;
    cur.total += 1;
    if (solvedIds.has(p.id)) cur.solved += 1;
  }

  const completed = new Set<string>();
  // If a category has 0 problems, treat it as completed so it doesn't block downstream categories.
  for (const [catId, s] of byCat.entries()) if (s.total === 0 || s.solved === s.total) completed.add(catId);

  return { byCat, completed };
}

export function computeStreaks(solvedByDate: Record<string, string[]>, today = new Date()) {
  const dates = Object.keys(solvedByDate).filter((d) => (solvedByDate[d] ?? []).length > 0);
  const dateSet = new Set(dates);

  const toDate = (d: Date) => isoDateLocal(d);
  const dec1 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);

  // Current streak requires solving today (NeetCode-style).
  let cur = 0;
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  while (dateSet.has(toDate(cursor))) {
    cur += 1;
    cursor = dec1(cursor);
  }

  // Best streak: scan backwards from today until we pass the earliest date (simple O(n log n)).
  const sorted = dates.slice().sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    if (!prev) {
      run = 1;
    } else {
      const prevDate = new Date(prev + "T00:00:00");
      const next = new Date(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate() + 1);
      const expected = toDate(next);
      run = d === expected ? run + 1 : 1;
    }
    prev = d;
    best = Math.max(best, run);
  }

  return { current: cur, best };
}
