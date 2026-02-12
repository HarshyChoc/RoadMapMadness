"use client";

import { useRouter } from "next/navigation";
import { UploadRoadmap } from "@/components/roadmap/UploadRoadmap";
import type { RoadmapMeta } from "@/lib/roadmap/storage";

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
      <div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-[#070a0f] text-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-white/85">{title}</div>
            <div className="mt-0.5 truncate text-[12px] text-white/45">Import a roadmap JSON and validate it</div>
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

export function ImportRoadmapModal({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: (meta: RoadmapMeta) => void;
}) {
  const router = useRouter();
  return (
    <Modal open={open} onClose={onClose} title="Import Roadmap JSON">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <UploadRoadmap
          onImported={(meta) => {
            onImported(meta);
            router.push(`/roadmap/${meta.id}`);
          }}
        />
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">Required schema</div>
          <div className="mt-2 grid grid-cols-1 gap-3 text-[12px] leading-6 text-white/55">
            <div className="rounded-xl border border-white/10 bg-black/10 p-3">
              <div className="font-semibold text-white/70">roadmap.categories[]</div>
              <div className="mt-1 font-mono text-[11px] text-white/45">
                {"{id,name,description,prereq_category_ids[]}"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/10 p-3">
              <div className="font-semibold text-white/70">roadmap.recommended_path[]</div>
              <div className="mt-1 font-mono text-[11px] text-white/45">topological order of category ids</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/10 p-3">
              <div className="font-semibold text-white/70">problems[] (optional)</div>
              <div className="mt-1 font-mono text-[11px] text-white/45">
                {"{id,title,prompt,category_id,difficulty,...}"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/10 p-3">
              <div className="font-semibold text-white/70">Validation</div>
              <div className="mt-1 text-[11px] text-white/45">
                Zod shape checks + semantic checks: unique ids, references exist, category prereqs are a DAG.
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

