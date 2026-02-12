"use client";

import type { NodeProps } from "reactflow";
import { Handle, Position } from "reactflow";
import type { CategoryNodeData } from "@/lib/roadmap/layout";

function pct(solved: number, total: number) {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((solved / total) * 100)));
}

export function CategoryNode({ data, selected }: NodeProps<CategoryNodeData>) {
  const p = pct(data.solved, data.total);
  const locked = data.locked;

  return (
    <div
      className={[
        "w-[240px] rounded-xl border backdrop-blur",
        locked ? "border-white/10 bg-[#0b1117]/70" : "border-white/15 bg-[#0f1720]/80",
        selected ? "ring-2 ring-emerald-300/40" : "ring-0",
        "shadow-[0_10px_30px_-16px_rgba(0,0,0,0.9)]",
      ].join(" ")}
    >
      <Handle type="target" position={Position.Top} className="!bg-white/30 !border-0" />
      <div className="px-4 pt-3 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold tracking-wide text-white/90">
              {data.title}
            </div>
            <div className="mt-0.5 line-clamp-2 text-[12px] leading-4 text-white/55">
              {data.description}
            </div>
          </div>
          <div
            className={[
              "shrink-0 rounded-full border px-2 py-1 text-[11px] font-semibold",
              locked ? "border-white/10 text-white/35" : "border-white/15 text-white/70",
            ].join(" ")}
            title={locked ? "Locked: complete prerequisites first" : "Unlocked"}
          >
            {locked ? "Locked" : `${data.solved}/${data.total}`}
          </div>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/8">
          <div
            className={[
              "h-full rounded-full",
              locked ? "bg-white/10" : "bg-gradient-to-r from-emerald-300/60 to-cyan-300/60",
            ].join(" ")}
            style={{ width: `${locked ? 0 : p}%` }}
          />
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-white/30 !border-0" />
    </div>
  );
}

