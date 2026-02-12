"use client";

import { useMemo } from "react";
import Link from "next/link";
import { RoadmapSchema, type RoadmapData } from "@/lib/roadmap/schema";
import { safeValidateSemantic } from "@/lib/roadmap/validateSemantic";
import { loadRoadmapLocal } from "@/lib/roadmap/storage";
import { loadRoadmapResourcesLocal, type RoadmapResources } from "@/lib/roadmap/resources";
import { loadRoadmapResearchLocal } from "@/lib/roadmap/research";
import { RoadmapView } from "@/components/roadmap/RoadmapView";
import sampleRoadmap from "../../../public/roadmaps/sample_neetcode_style.json";

export function RoadmapLoader({ roadmapId }: { roadmapId: string }) {
  // NOTE: ESLint (core-web-vitals) discourages setState in effects. Keep loader synchronous:
  // - sample is bundled via JSON import
  // - user roadmaps come from localStorage
  const { data, resources, error } = useMemo(
    (): { data: RoadmapData | null; resources: RoadmapResources | null; error: string | null } => {
    try {
      let raw: unknown | null = null;
      let r: RoadmapResources | null = null;
      if (roadmapId === "sample") {
        raw = sampleRoadmap;
      } else {
        raw = loadRoadmapLocal(roadmapId);
        r = loadRoadmapResourcesLocal(roadmapId);
        if (!r) {
          // Back-compat: older roadmaps stored only sources in research.
          const legacy = loadRoadmapResearchLocal(roadmapId);
          if (legacy?.sources?.length) {
            r = { roadmap_id: roadmapId, sources: legacy.sources.map((s) => ({ url: s.url, title: s.title })), resources: [] };
          }
        }
      }

      if (!raw) return { data: null, resources: null, error: "Roadmap not found" };
      const parsed = RoadmapSchema.safeParse(raw);
      if (!parsed.success) return { data: null, resources: null, error: "Roadmap JSON failed schema validation" };

      const sem = safeValidateSemantic(parsed.data);
      if (!sem.ok) return { data: null, resources: null, error: `Roadmap JSON failed semantic validation: ${sem.error}` };
      return { data: parsed.data, resources: r, error: null };
    } catch (e) {
      return { data: null, resources: null, error: e instanceof Error ? e.message : String(e) };
    }
    },
    [roadmapId],
  );

  if (error) {
    return (
      <div className="min-h-dvh bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">Roadmap</div>
          <div className="mt-2 text-[16px] font-semibold text-white/85">Could not load</div>
          <div className="mt-2 text-[13px] leading-6 text-white/55">{error}</div>
          <div className="mt-4">
            <Link
              href="/"
              className="inline-flex rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12px] font-semibold text-white/75 hover:bg-white/8"
            >
              Back to library
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-dvh bg-black px-6 py-10 text-white">
        <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">Roadmap</div>
          <div className="mt-2 text-[16px] font-semibold text-white/85">Could not load</div>
          <div className="mt-2 text-[13px] leading-6 text-white/55">Unknown error</div>
          <div className="mt-4">
            <Link
              href="/"
              className="inline-flex rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12px] font-semibold text-white/75 hover:bg-white/8"
            >
              Back to library
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <RoadmapView key={roadmapId} roadmapId={roadmapId} data={data} resources={resources} />;
}
