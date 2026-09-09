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
  const recSeen = new Set<string>();
  for (const id of rec) {
    uniqOrThrow("recommended_path category", id, recSeen);
    if (!catIdSet.has(id)) throw new Error(`recommended_path contains unknown category id: ${id}`);
  }

  assertAcyclic("Category", data.roadmap.categories.map((c) => ({ id: c.id, prerequisites: c.prereq_category_ids })));
  assertAcyclic("Problem", data.problems.map((p) => ({ id: p.id, prerequisites: p.prereq_problem_ids })));

}

function assertAcyclic(kind: string, nodes: { id: string; prerequisites: string[] }[]) {
  const indegree = new Map(nodes.map((node) => [node.id, node.prerequisites.length]));
  const children = new Map(nodes.map((node) => [node.id, [] as string[]]));
  for (const node of nodes) for (const id of node.prerequisites) children.get(id)!.push(node.id);
  const queue = nodes.filter((node) => !indegree.get(node.id)).map((node) => node.id);
  let processed = 0;
  while (processed < queue.length) {
    const id = queue[processed++];
    for (const child of children.get(id)!) {
      const remaining = indegree.get(child)! - 1;
      indegree.set(child, remaining);
      if (remaining === 0) queue.push(child);
    }
  }
  if (processed !== nodes.length) throw new Error(`${kind} graph contains a cycle (must be a DAG)`);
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

