import { LocalRoadmap } from "@/components/roadmap/LocalRoadmap";

export default async function Page({ params }: { params: Promise<{ roadmapId: string }> }) {
  const { roadmapId } = await params;
  return <LocalRoadmap roadmapId={roadmapId} />;
}

