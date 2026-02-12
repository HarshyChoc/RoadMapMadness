export type RoadmapSource = {
  url: string;
  title?: string;
  why?: string;
};

export type RoadmapResearch = {
  generated_at: string; // ISO
  sources: RoadmapSource[];
};

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function researchKey(roadmapId: string) {
  return `cg:roadmap:${roadmapId}:research`;
}

export function saveRoadmapResearchLocal(roadmapId: string, research: RoadmapResearch) {
  if (!isBrowser()) return;
  window.localStorage.setItem(researchKey(roadmapId), JSON.stringify(research));
}

export function loadRoadmapResearchLocal(roadmapId: string): RoadmapResearch | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(researchKey(roadmapId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const po = parsed as Record<string, unknown>;
    const sources = Array.isArray(po.sources) ? po.sources : [];
    return {
      generated_at: typeof po.generated_at === "string" ? po.generated_at : "",
      sources: sources
        .filter((s) => s && typeof s === "object")
        .map((s) => {
          const so = s as Record<string, unknown>;
          return {
            url: typeof so.url === "string" ? so.url : "",
            title: typeof so.title === "string" ? so.title : undefined,
            why: typeof so.why === "string" ? so.why : undefined,
          };
        })
        .filter((s) => s.url.length > 0),
    };
  } catch {
    return null;
  }
}

export function deleteRoadmapResearchLocal(roadmapId: string) {
  if (!isBrowser()) return;
  window.localStorage.removeItem(researchKey(roadmapId));
}
