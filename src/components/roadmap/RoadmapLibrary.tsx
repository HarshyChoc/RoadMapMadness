"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteRoadmapLocal, loadRoadmapIndex, type RoadmapMeta } from "@/lib/roadmap/storage";
import { UploadRoadmap } from "@/components/roadmap/UploadRoadmap";

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, { month: "short", day: "2-digit", year: "numeric" });
  } catch {
    return iso;
  }
}

export function RoadmapLibrary() {
  const router = useRouter();
  const [items, setItems] = useState<RoadmapMeta[]>([]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setItems(loadRoadmapIndex()));
    return () => cancelAnimationFrame(frame);
  }, []);

  function refresh() {
    setItems(loadRoadmapIndex());
  }

  return (
    <div className="min-h-dvh bg-[radial-gradient(1200px_700px_at_15%_-10%,rgba(16,185,129,0.16),transparent_60%),radial-gradient(900px_600px_at_90%_0%,rgba(34,211,238,0.12),transparent_60%),linear-gradient(180deg,#06080b,#070a0f_45%,#070b12)] px-6 py-10 text-white">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <div className="text-[12px] font-semibold tracking-wide text-white/45">RoadMap Madness</div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white/90">Turn a topic into a path.</h1>
            <p className="mt-2 max-w-2xl text-[14px] leading-6 text-white/55">
              Explore prerequisites, practise one problem at a time, and keep your progress on this device. Start with the sample or import your own JSON. No account or API key needed.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/create"
              className="rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-[13px] font-semibold text-emerald-100/90 hover:bg-emerald-300/15"
            >
              Optional AI builder
            </Link>
            <Link
              href="/roadmap/sample"
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-[13px] font-semibold text-white/80 hover:bg-white/8"
            >
              Open sample
            </Link>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <UploadRoadmap
            onImported={(meta) => {
              refresh();
              router.push(`/roadmap/${meta.id}`);
            }}
          />

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-[12px] font-semibold tracking-wide text-white/50">Your Roadmaps</div>
            <div className="mt-1 text-[14px] font-semibold text-white/85">
              {items.length ? `${items.length} imported` : "None imported yet"}
            </div>

            <div className="mt-4 space-y-2">
              {items.length ? (
                items.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/10 px-3 py-3"
                  >
                    <button
                      type="button"
                      className="min-w-0 text-left"
                      onClick={() => router.push(`/roadmap/${m.id}`)}
                      title="Open roadmap"
                    >
                      <div className="truncate text-[13px] font-semibold text-white/80">{m.title}</div>
                      <div className="mt-0.5 truncate text-[11px] font-semibold text-white/40">
                        {m.format_id} v{m.format_version} · {fmtDate(m.created_at)}
                      </div>
                    </button>
                    <button
                      type="button"
                      className="rounded-lg border border-white/10 bg-black/10 px-2 py-1 text-[11px] font-semibold text-white/55 hover:bg-black/15"
                      onClick={() => {
                        deleteRoadmapLocal(m.id);
                        refresh();
                      }}
                      title="Delete roadmap"
                    >
                      Delete
                    </button>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-white/10 bg-black/10 p-3 text-[12px] text-white/45">
                  Import a JSON roadmap to see it here.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">Canonical schema</div>
          <div className="mt-2 grid grid-cols-1 gap-3 text-[12px] leading-6 text-white/55 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-black/10 p-3">
              <div className="font-semibold text-white/70">roadmap.categories[]</div>
              <div className="mt-1 font-mono text-[11px] text-white/45">
                {"{id,name,description,prereq_category_ids[]}"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/10 p-3">
              <div className="font-semibold text-white/70">problems[]</div>
              <div className="mt-1 font-mono text-[11px] text-white/45">
                {"{id,title,prompt,category_id,difficulty,skills[],...}"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/10 p-3">
              <div className="font-semibold text-white/70">roadmap.edges[] (optional)</div>
              <div className="mt-1 font-mono text-[11px] text-white/45">
                {"{from,to,reason}"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/10 p-3">
              <div className="font-semibold text-white/70">format_id / format_version</div>
              <div className="mt-1 text-[11px] text-white/45">Supported format: roadmap_v1, version 1.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
