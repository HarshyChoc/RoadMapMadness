import dagre from "dagre";
import type { Category, RoadmapData } from "@/lib/roadmap/schema";
import type { Edge, Node } from "reactflow";

export type CategoryNodeData = {
  categoryId: string;
  title: string;
  description: string;
  solved: number;
  total: number;
  locked: boolean;
};

const NODE_W = 240;
const NODE_H = 86;

export function buildEdgesFromPrereqs(categories: Category[]): Edge[] {
  const edges: Edge[] = [];
  for (const c of categories) {
    for (const pre of c.prereq_category_ids ?? []) {
      edges.push({
        id: `e:${pre}->${c.id}`,
        source: pre,
        target: c.id,
        type: "smoothstep",
      });
    }
  }
  return edges;
}

export function layoutCategoriesTB(
  data: RoadmapData,
  nodeDataById: Map<string, CategoryNodeData>,
): { nodes: Node<CategoryNodeData>[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB", nodesep: 42, ranksep: 72, marginx: 24, marginy: 24 });

  for (const c of data.roadmap.categories) g.setNode(c.id, { width: NODE_W, height: NODE_H });
  const edges = buildEdgesFromPrereqs(data.roadmap.categories);
  for (const e of edges) g.setEdge(e.source, e.target);

  dagre.layout(g);

  const nodes: Node<CategoryNodeData>[] = data.roadmap.categories.map((c) => {
    const p = g.node(c.id) as { x: number; y: number } | undefined;
    const nd = nodeDataById.get(c.id);
    return {
      id: c.id,
      type: "category",
      position: { x: (p?.x ?? 0) - NODE_W / 2, y: (p?.y ?? 0) - NODE_H / 2 },
      data:
        nd ??
        ({
          categoryId: c.id,
          title: c.name,
          description: c.description,
          solved: 0,
          total: 0,
          locked: false,
        } satisfies CategoryNodeData),
    };
  });

  return { nodes, edges };
}

