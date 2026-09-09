"use client";

import dynamic from "next/dynamic";

// Saved maps and progress exist only in this browser. Mount once after hydration
// so an empty server render cannot overwrite the user's saved progress.
const RoadmapLoader = dynamic(
  () => import("./RoadmapLoader").then((module) => module.RoadmapLoader),
  { ssr: false, loading: () => <p className="p-8">Opening your roadmap…</p> },
);

export function LocalRoadmap({ roadmapId }: { roadmapId: string }) {
  return <RoadmapLoader roadmapId={roadmapId} />;
}
