export type RoadmapAgentTrace = {
  models_used?: string[];
  model_usage?: Array<{
    provider: "openai" | "gemini";
    model: string;
    calls: number;
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
  }>;
  token_usage?: {
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
  };
  topic_summary: string;
  constraints: {
    timeframe?: string | null;
    hoursPerWeek?: number | null;
    experienceLevel?: string | null;
    goalProjects?: string[] | null;
  };
  research_queries: string[];
  plan_stats?: { nodes: number; resources: number; problems: number };
  repairs: number;
};

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function traceKey(roadmapId: string) {
  return `cg:roadmap:${roadmapId}:trace`;
}

export function saveRoadmapTraceLocal(roadmapId: string, trace: RoadmapAgentTrace) {
  if (!isBrowser()) return;
  window.localStorage.setItem(traceKey(roadmapId), JSON.stringify(trace));
}

export function loadRoadmapTraceLocal(roadmapId: string): RoadmapAgentTrace | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(traceKey(roadmapId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as RoadmapAgentTrace;
  } catch {
    return null;
  }
}

export function deleteRoadmapTraceLocal(roadmapId: string) {
  if (!isBrowser()) return;
  window.localStorage.removeItem(traceKey(roadmapId));
}
