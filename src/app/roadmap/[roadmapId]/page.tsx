import { RoadmapLoader } from "@/components/roadmap/RoadmapLoader";

export default async function Page({ params }: { params: Promise<{ roadmapId: string }> }) {
  const { roadmapId } = await params;
  return <RoadmapLoader roadmapId={roadmapId} />;
}

