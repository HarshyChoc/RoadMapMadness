export type ResourceKind = "video" | "article" | "course" | "docs" | "problem_set" | "tool";

export type RoadmapResource = {
  id: string; // unique slug
  kind: ResourceKind;
  title: string;
  url: string;
  provider?: string;
  difficulty?: "Easy" | "Medium" | "Hard";
  minutes?: number;
  why: string;
  category_id?: string;
  problem_id?: string;
  tags?: string[];
};

export type RoadmapResources = {
  roadmap_id: string;
  sources: Array<{ url: string; title?: string }>;
  resources: RoadmapResource[];
};

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function resourcesKey(roadmapId: string) {
  return `cg:roadmap:${roadmapId}:resources`;
}

export function saveRoadmapResourcesLocal(roadmapId: string, payload: RoadmapResources) {
  if (!isBrowser()) return;
  window.localStorage.setItem(resourcesKey(roadmapId), JSON.stringify(payload));
}

export function loadRoadmapResourcesLocal(roadmapId: string): RoadmapResources | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(resourcesKey(roadmapId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as RoadmapResources;
  } catch {
    return null;
  }
}

export function deleteRoadmapResourcesLocal(roadmapId: string) {
  if (!isBrowser()) return;
  window.localStorage.removeItem(resourcesKey(roadmapId));
}

