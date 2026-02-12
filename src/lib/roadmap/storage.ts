import type { RoadmapData } from "@/lib/roadmap/schema";
import { emptyProgress, type RoadmapProgress } from "@/lib/roadmap/progress";
import { deleteRoadmapResearchLocal } from "@/lib/roadmap/research";
import { deleteRoadmapTraceLocal } from "@/lib/roadmap/trace";
import { deleteRoadmapChat } from "@/lib/chat/storage";
import { deleteRoadmapResourcesLocal } from "@/lib/roadmap/resources";

export type RoadmapMeta = {
  id: string;
  title: string;
  format_id: string;
  format_version: number;
  created_at: string; // ISO
};

const INDEX_KEY = "cg:roadmaps:index";

function roadmapKey(id: string) {
  return `cg:roadmap:${id}:data`;
}
function progressKey(id: string) {
  return `cg:roadmap:${id}:progress`;
}

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadRoadmapIndex(): RoadmapMeta[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RoadmapMeta[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRoadmapIndex(next: RoadmapMeta[]) {
  window.localStorage.setItem(INDEX_KEY, JSON.stringify(next));
}

export function saveRoadmapToLocal(data: RoadmapData): RoadmapMeta {
  if (!isBrowser()) throw new Error("localStorage not available");
  const id = crypto.randomUUID();
  const created_at = new Date().toISOString();
  const meta: RoadmapMeta = {
    id,
    title: data.title,
    format_id: data.format_id,
    format_version: data.format_version,
    created_at,
  };

  window.localStorage.setItem(roadmapKey(id), JSON.stringify(data));

  const index = loadRoadmapIndex();
  saveRoadmapIndex([meta, ...index.filter((m) => m.id !== id)]);

  // Initialize progress.
  window.localStorage.setItem(progressKey(id), JSON.stringify(emptyProgress()));

  return meta;
}

export function deleteRoadmapLocal(id: string) {
  if (!isBrowser()) return;
  window.localStorage.removeItem(roadmapKey(id));
  window.localStorage.removeItem(progressKey(id));
  deleteRoadmapResearchLocal(id);
  deleteRoadmapResourcesLocal(id);
  deleteRoadmapTraceLocal(id);
  deleteRoadmapChat(id);
  const index = loadRoadmapIndex().filter((m) => m.id !== id);
  saveRoadmapIndex(index);
}

export function loadRoadmapLocal(id: string): RoadmapData | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(roadmapKey(id));
    if (!raw) return null;
    return JSON.parse(raw) as RoadmapData;
  } catch {
    return null;
  }
}

export function loadProgressLocal(roadmapId: string): RoadmapProgress {
  if (!isBrowser()) return emptyProgress();
  try {
    const raw = window.localStorage.getItem(progressKey(roadmapId));
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as RoadmapProgress;
    if (!parsed || typeof parsed !== "object") return emptyProgress();
    return {
      solved_problem_ids: Array.isArray(parsed.solved_problem_ids) ? parsed.solved_problem_ids : [],
      solved_by_date: parsed.solved_by_date && typeof parsed.solved_by_date === "object" ? parsed.solved_by_date : {},
      notes_by_problem:
        parsed.notes_by_problem && typeof parsed.notes_by_problem === "object" ? parsed.notes_by_problem : {},
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgressLocal(roadmapId: string, progress: RoadmapProgress) {
  if (!isBrowser()) return;
  window.localStorage.setItem(progressKey(roadmapId), JSON.stringify(progress));
}
