import type { RoadmapData } from "@/lib/roadmap/schema";

function uniqOrThrow(kind: string, id: string, seen: Set<string>) {
  if (seen.has(id)) throw new Error(`Duplicate ${kind} id: ${id}`);
  seen.add(id);
}

function toIdSet(ids: string[]) {
  const s = new Set<string>();
  for (const id of ids) s.add(id);
  return s;
}

export function validateSemantic(data: RoadmapData) {
  const catIdSet = new Set<string>();
  for (const c of data.roadmap.categories) uniqOrThrow("category", c.id, catIdSet);

  const problemIdSet = new Set<string>();
  for (const p of data.problems) uniqOrThrow("problem", p.id, problemIdSet);

  // Category prereqs must exist.
  for (const c of data.roadmap.categories) {
    for (const pre of c.prereq_category_ids ?? []) {
      if (!catIdSet.has(pre)) {
        throw new Error(`Category ${c.id} prereq_category_ids contains unknown id: ${pre}`);
      }
      if (pre === c.id) throw new Error(`Category ${c.id} cannot depend on itself`);
    }
  }

  // Edges must reference known categories (edges are optional and do not define prerequisites by themselves).
  for (const e of data.roadmap.edges ?? []) {
    if (!catIdSet.has(e.from) || !catIdSet.has(e.to)) {
      throw new Error(`Edge ${e.from} -> ${e.to} references an unknown category id`);
    }
    if (e.from === e.to) throw new Error(`Edge ${e.from} -> ${e.to} is a self-loop`);
  }

  // Problems must reference known categories and prereq problems must exist.
  for (const p of data.problems) {
    if (!catIdSet.has(p.category_id)) {
      throw new Error(`Problem ${p.id} has invalid category_id: ${p.category_id}`);
    }
    for (const pre of p.prereq_problem_ids ?? []) {
      if (pre === p.id) throw new Error(`Problem ${p.id} cannot list itself as a prerequisite`);
      if (!problemIdSet.has(pre)) throw new Error(`Problem ${p.id} prereq_problem_ids contains unknown id: ${pre}`);
    }
  }

  // recommended_path must reference known categories.
  const rec = data.roadmap.recommended_path ?? [];
  for (const id of rec) {
    if (!catIdSet.has(id)) throw new Error(`recommended_path contains unknown category id: ${id}`);
  }

  // Category DAG check (Kahn) using prereq_category_ids.
  const indeg = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const c of data.roadmap.categories) {
    indeg.set(c.id, 0);
    adj.set(c.id, []);
  }
  for (const c of data.roadmap.categories) {
    for (const pre of c.prereq_category_ids ?? []) {
      indeg.set(c.id, (indeg.get(c.id) ?? 0) + 1);
      adj.get(pre)!.push(c.id);
    }
  }

  const q: string[] = [];
  for (const [id, d] of indeg.entries()) if (d === 0) q.push(id);

  let seen = 0;
  while (q.length) {
    const cur = q.shift()!;
    seen++;
    for (const nxt of adj.get(cur) ?? []) {
      const nd = (indeg.get(nxt) ?? 0) - 1;
      indeg.set(nxt, nd);
      if (nd === 0) q.push(nxt);
    }
  }

  if (seen !== data.roadmap.categories.length) {
    throw new Error("Category graph contains a cycle (must be a DAG)");
  }

  // Optional sanity: if a problem prereq exists, ensure it's not in the future w.r.t. category unlock order.
  // (We keep this as a soft rule to avoid rejecting legitimate cross-category prereqs.)
}

export function safeValidateSemantic(data: RoadmapData) {
  try {
    validateSemantic(data);
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
  }
}

export function buildCategoryPrereqMap(data: RoadmapData) {
  const map = new Map<string, Set<string>>();
  for (const c of data.roadmap.categories) map.set(c.id, toIdSet(c.prereq_category_ids ?? []));
  return map;
}

