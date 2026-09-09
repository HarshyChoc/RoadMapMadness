"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ReactFlow, { Background, Controls, MiniMap, ReactFlowProvider } from "reactflow";
import "reactflow/dist/style.css";

import type { RoadmapData } from "@/lib/roadmap/schema";
import { buildCategoryPrereqMap } from "@/lib/roadmap/validateSemantic";
import { categoryStats, countSolvedByDifficulty, emptyProgress, toggleSolved } from "@/lib/roadmap/progress";
import type { RoadmapProgress } from "@/lib/roadmap/progress";
import { loadProgressLocal, saveProgressLocal, saveRoadmapToLocal } from "@/lib/roadmap/storage";
import { layoutCategoriesTB, type CategoryNodeData } from "@/lib/roadmap/layout";

import { CategoryNode } from "@/components/roadmap/CategoryNode";
import { RoadmapSidebar } from "@/components/roadmap/RoadmapSidebar";
import type { RoadmapResources } from "@/lib/roadmap/resources";

type Props = {
  roadmapId: string;
  data: RoadmapData;
  resources?: RoadmapResources | null;
};

export function RoadmapView({ roadmapId, data, resources }: Props) {
  const router = useRouter();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => data.roadmap.categories[0]?.id ?? "");
  const [progress, setProgress] = useState<RoadmapProgress>(() =>
    roadmapId === "sample" ? emptyProgress() : loadProgressLocal(roadmapId),
  );

  useEffect(() => {
    if (roadmapId === "sample") return;
    saveProgressLocal(roadmapId, progress);
  }, [roadmapId, progress]);

  const solvedSet = useMemo(() => new Set(progress.solved_problem_ids), [progress.solved_problem_ids]);
  const { byCat, completed } = useMemo(() => categoryStats(data, solvedSet), [data, solvedSet]);

  const prereqMap = useMemo(() => buildCategoryPrereqMap(data), [data]);
  const lockedSet = useMemo(() => {
    const locked = new Set<string>();
    for (const c of data.roadmap.categories) {
      const prereqs = prereqMap.get(c.id) ?? new Set<string>();
      for (const pre of prereqs) {
        if (!completed.has(pre)) {
          locked.add(c.id);
          break;
        }
      }
    }
    return locked;
  }, [data.roadmap.categories, prereqMap, completed]);

  const nodeDataById = useMemo(() => {
    const m = new Map<string, CategoryNodeData>();
    for (const c of data.roadmap.categories) {
      const stats = byCat.get(c.id) ?? { solved: 0, total: 0 };
      m.set(c.id, {
        categoryId: c.id,
        title: c.name,
        description: c.description,
        solved: stats.solved,
        total: stats.total,
        locked: lockedSet.has(c.id),
      });
    }
    return m;
  }, [data.roadmap.categories, byCat, lockedSet]);

  const layout = useMemo(() => layoutCategoriesTB(data, nodeDataById), [data, nodeDataById]);
  const nodes = useMemo(
    () =>
      layout.nodes.map((n) => ({
        ...n,
        selected: n.id === selectedCategoryId,
      })),
    [layout.nodes, selectedCategoryId],
  );

  const edges = useMemo(
    () =>
      layout.edges.map((e) => {
        const lockedTarget = lockedSet.has(e.target);
        return {
          ...e,
          style: lockedTarget
            ? { stroke: "rgba(255,255,255,0.15)", strokeWidth: 1.5, strokeDasharray: "4 6" }
            : { stroke: "rgba(110,231,183,0.35)", strokeWidth: 1.75 },
        };
      }),
    [layout.edges, lockedSet],
  );

  const problems = data.problems;
  const solvedByDiff = useMemo(() => countSolvedByDifficulty(problems, solvedSet), [problems, solvedSet]);

  const totalSolved = progress.solved_problem_ids.length;
  const totalProblems = problems.length;

  return (
    <div className="min-h-dvh w-full lg:h-dvh lg:overflow-hidden bg-[radial-gradient(1200px_700px_at_20%_-10%,rgba(16,185,129,0.16),transparent_60%),radial-gradient(900px_600px_at_90%_10%,rgba(34,211,238,0.12),transparent_60%),linear-gradient(180deg,#06080b,#070a0f_45%,#070b12)]">
      <div className="flex min-h-dvh flex-col lg:h-full lg:flex-row">
        <div className="flex h-[65dvh] min-h-[420px] min-w-0 flex-col lg:h-auto lg:flex-1">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold tracking-wide text-white/85">
                {data.title}
              </div>
              <div className="mt-0.5 truncate text-[12px] text-white/50">
                {totalSolved}/{totalProblems} solved · Easy {solvedByDiff.Easy} · Med {solvedByDiff.Medium} · Hard{" "}
                {solvedByDiff.Hard}
              </div>
            </div>
          <div className="flex flex-wrap items-center gap-2">
              {roadmapId === "sample" ? (
                <button type="button" className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/80"
                  onClick={() => { const saved = saveRoadmapToLocal(data); saveProgressLocal(saved.id, progress); router.push(`/roadmap/${saved.id}`); }}>
                  Save a copy
                </button>
              ) : null}
              <button type="button" className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/80"
                onClick={() => {
                  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
                  const link = document.createElement("a"); link.href = url; link.download = "roadmap.json"; link.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                }}>Export JSON</button>
              <Link
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[12px] font-semibold text-white/75 hover:bg-white/10"
                href="/"
              >
                Roadmaps
              </Link>
            </div>
          </div>

          <div className="relative min-h-0 flex-1">
            <ReactFlowProvider>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={{ category: CategoryNode }}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                onNodeClick={(_, node) => {
                  setSelectedCategoryId(node.id);
                }}
                nodesDraggable={false}
                nodesConnectable={false}
                elementsSelectable
              >
                <Background color="rgba(255,255,255,0.06)" gap={20} />
                <MiniMap
                  pannable
                  zoomable
                  nodeStrokeColor={() => "rgba(255,255,255,0.08)"}
                  nodeColor={() => "rgba(255,255,255,0.08)"}
                  maskColor="rgba(0,0,0,0.35)"
                  className="!bg-black/20 !border !border-white/10 !rounded-xl"
                />
                <Controls className="!bg-black/20 !border !border-white/10 !rounded-xl" />
              </ReactFlow>
            </ReactFlowProvider>
          </div>
        </div>

        <RoadmapSidebar
          data={data}
          selectedCategoryId={selectedCategoryId}
          locked={lockedSet.has(selectedCategoryId)}
          prereqCategoryIds={[...(prereqMap.get(selectedCategoryId) ?? new Set())]}
          progress={progress}
          resources={resources}
          onToggleSolved={(problemId) => setProgress((p) => toggleSolved(p, problemId))}
          onSetNote={(problemId, note) =>
            setProgress((p) => ({ ...p, notes_by_problem: { ...p.notes_by_problem, [problemId]: note } }))
          }
        />
      </div>
    </div>
  );
}
