"use client";

import { RoadmapSchema } from "@/lib/roadmap/schema";

function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur">
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-[#070a0f] text-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-white/85">{title}</div>
            <div className="mt-0.5 truncate text-[12px] text-white/45">Canonical JSON format for any topic</div>
          </div>
          <button
            type="button"
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12px] font-semibold text-white/70 hover:bg-white/8"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export function SchemaModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const example = {
    format_id: "roadmap_v1",
    format_version: 1,
    title: "Example Topic Roadmap",
    target_user: { timeframe: "8 weeks", hoursPerWeek: 6, experienceLevel: "beginner" },
    roadmap: {
      categories: [
        { id: "foundations", name: "Foundations", description: "Core prerequisites.", prereq_category_ids: [] },
        { id: "core", name: "Core", description: "Main concepts.", prereq_category_ids: ["foundations"] },
      ],
      edges: [{ from: "foundations", to: "core", reason: "Core builds on foundations." }],
      recommended_path: ["foundations", "core"],
    },
    problems: [
      {
        id: "p_found_1",
        title: "Warmup Problem",
        prompt: "Do X and explain Y.",
        category_id: "foundations",
        difficulty: "Easy",
        skills: ["skill-a"],
        prereq_problem_ids: [],
        common_mistakes: ["Mistake 1"],
        answer_format: "Short explanation + steps",
        why_this_matters: "Builds intuition.",
      },
    ],
    coverage_checklist: { foundations: ["item 1", "item 2"] },
  };

  return (
    <Modal open={open} onClose={onClose} title="Roadmap Schema">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">roadmap.categories[]</div>
          <div className="mt-2 font-mono text-[11px] text-white/55">
            {"{id,name,description,prereq_category_ids[]}"}
          </div>
          <div className="mt-2 text-[12px] text-white/45">Prereqs live on categories; must form a DAG.</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">problems[]</div>
          <div className="mt-2 font-mono text-[11px] text-white/55">
            {"{id,title,prompt,category_id,difficulty,skills[],...}"}
          </div>
          <div className="mt-2 text-[12px] text-white/45">Optional; you can start with empty problems.</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">roadmap.edges[]</div>
          <div className="mt-2 font-mono text-[11px] text-white/55">
            {"{from,to,reason}"}
          </div>
          <div className="mt-2 text-[12px] text-white/45">
            Optional visuals; prerequisites are enforced via prereq_category_ids.
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">format_id / format_version</div>
          <div className="mt-2 text-[12px] text-white/45">Future-proof uploads and migrations.</div>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="text-[12px] font-semibold tracking-wide text-white/50">Example JSON</div>
        <pre className="mt-2 overflow-auto rounded-xl border border-white/10 bg-black/20 p-3 text-[11px] text-white/65">
          {JSON.stringify(example, null, 2)}
        </pre>
        <div className="mt-3 text-[12px] text-white/45">
          Validation: Zod shape checks + semantic checks (unique ids, references exist, category prereqs are acyclic).
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="text-[12px] font-semibold tracking-wide text-white/50">Zod schema (reference)</div>
        <pre className="mt-2 overflow-auto rounded-xl border border-white/10 bg-black/20 p-3 text-[11px] text-white/65">
          {RoadmapSchema.toString()}
        </pre>
      </div>
    </Modal>
  );
}

