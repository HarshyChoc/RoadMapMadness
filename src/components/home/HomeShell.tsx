"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { deleteRoadmapLocal, loadRoadmapIndex, type RoadmapMeta } from "@/lib/roadmap/storage";
import { ImportRoadmapModal } from "@/components/roadmap/ImportRoadmapModal";
import { SchemaModal } from "@/components/roadmap/SchemaModal";
import { AIRoadmapChat } from "@/components/create/AIRoadmapChat";

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "2-digit", year: "numeric" });
  } catch {
    return iso;
  }
}

function sidebarItem(active: boolean) {
  return [
    "w-full rounded-xl border px-3 py-2 text-left transition",
    active ? "border-white/20 bg-white/8" : "border-white/10 bg-black/10 hover:bg-black/15",
  ].join(" ");
}

export function HomeShell({}: { initialMode?: "chat" }) {
  const router = useRouter();
  const [items, setItems] = useState<RoadmapMeta[]>([]);
  const [selectedId, setSelectedId] = useState<string>("draft");

  const [sidebarTab, setSidebarTab] = useState<"roadmaps" | "schema">("roadmaps");
  const [importOpen, setImportOpen] = useState(false);
  const [schemaOpen, setSchemaOpen] = useState(false);

  function refresh() {
    setItems(loadRoadmapIndex());
  }

  useEffect(() => {
    // Hydration-safe load: localStorage is client-only.
    const raf = window.requestAnimationFrame(() => refresh());
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    // Best-effort refresh when localStorage changes (other tabs).
    function onStorage(e: StorageEvent) {
      if (!e.key) return;
      if (!e.key.startsWith("cg:roadmaps:index") && !e.key.startsWith("cg:roadmap:")) return;
      refresh();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const selectedMeta = useMemo(() => items.find((x) => x.id === selectedId) ?? null, [items, selectedId]);

  return (
    <div className="min-h-dvh bg-[radial-gradient(1200px_700px_at_15%_-10%,rgba(16,185,129,0.14),transparent_60%),radial-gradient(900px_600px_at_90%_0%,rgba(34,211,238,0.10),transparent_60%),linear-gradient(180deg,#06080b,#070a0f_45%,#070b12)] text-white">
      <div className="flex min-h-dvh">
        <aside className="hidden w-[320px] shrink-0 border-r border-white/10 bg-black/20 p-3 backdrop-blur md:block">
          <div className="flex items-center justify-between gap-2 px-1 py-1">
            <div className="min-w-0">
              <div className="text-[12px] font-semibold tracking-wide text-white/60">RoadMap Madness</div>
              <div className="mt-0.5 text-[11px] text-white/35">Roadmaps as conversations</div>
            </div>
            <div className="flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-black/10 p-1">
              <button
                type="button"
                className={[
                  "rounded-lg px-2 py-1 text-[11px] font-semibold transition",
                  sidebarTab === "roadmaps" ? "bg-white/10 text-white/85" : "text-white/55 hover:bg-white/5",
                ].join(" ")}
                onClick={() => setSidebarTab("roadmaps")}
              >
                Roadmaps
              </button>
              <button
                type="button"
                className={[
                  "rounded-lg px-2 py-1 text-[11px] font-semibold transition",
                  sidebarTab === "schema" ? "bg-white/10 text-white/85" : "text-white/55 hover:bg-white/5",
                ].join(" ")}
                onClick={() => setSidebarTab("schema")}
              >
                Schema
              </button>
            </div>
          </div>

          {sidebarTab === "roadmaps" ? (
            <>
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  className={sidebarItem(selectedId === "draft")}
                  onClick={() => setSelectedId("draft")}
                  title="Start a new chat"
                >
                  <div className="truncate text-[12px] font-semibold text-white/80">New roadmap</div>
                  <div className="mt-0.5 truncate text-[11px] font-semibold text-white/35">Chat with AI</div>
                </button>
              </div>

              <div className="mt-3 border-t border-white/10 pt-3">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="text-[11px] font-semibold tracking-wide text-white/40">Your roadmaps</div>
                  <button
                    type="button"
                    className="rounded-lg border border-white/10 bg-black/10 px-2 py-1 text-[11px] font-semibold text-white/70 hover:bg-black/15"
                    onClick={() => setImportOpen(true)}
                    title="Import roadmap JSON"
                  >
                    Import
                  </button>
                </div>
                <div className="mt-2 space-y-2">
                  {items.length ? (
                    items.map((m) => (
                      <div key={m.id} className={sidebarItem(selectedId === m.id)}>
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            className="min-w-0 flex-1 text-left"
                            onClick={() => setSelectedId(m.id)}
                            title="Open conversation"
                          >
                            <div className="truncate text-[12px] font-semibold text-white/80">{m.title}</div>
                            <div className="mt-0.5 truncate text-[11px] font-semibold text-white/35">
                              {fmtDate(m.created_at)}
                            </div>
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-white/10 bg-black/10 px-2 py-1 text-[11px] font-semibold text-white/55 hover:bg-black/15"
                            onClick={() => {
                              deleteRoadmapLocal(m.id);
                              refresh();
                              if (selectedId === m.id) setSelectedId("draft");
                            }}
                            title="Delete roadmap"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-xl border border-white/10 bg-black/10 p-3 text-[12px] text-white/45">
                      No roadmaps yet. Create one with AI or import JSON.
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 border-t border-white/10 pt-3">
                <Link
                  href="/roadmap/sample"
                  className={[
                    "block w-full rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-left transition hover:bg-black/15",
                  ].join(" ")}
                >
                  <div className="truncate text-[12px] font-semibold text-white/80">Open sample</div>
                  <div className="mt-0.5 truncate text-[11px] font-semibold text-white/35">See a full roadmap</div>
                </Link>
              </div>
            </>
          ) : (
            <div className="mt-3 space-y-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-[12px] font-semibold tracking-wide text-white/50">Canonical schema</div>
                <div className="mt-2 space-y-2 text-[12px] leading-6 text-white/55">
                  <div className="rounded-xl border border-white/10 bg-black/10 p-3">
                    <div className="font-semibold text-white/70">roadmap.categories[]</div>
                    <div className="mt-1 font-mono text-[11px] text-white/45">
                      {"{id,name,description,prereq_category_ids[]}"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/10 p-3">
                    <div className="font-semibold text-white/70">roadmap.recommended_path[]</div>
                    <div className="mt-1 text-[11px] text-white/45">topological order of category ids</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/10 p-3">
                    <div className="font-semibold text-white/70">problems[] (optional)</div>
                    <div className="mt-1 font-mono text-[11px] text-white/45">
                      {"{id,title,prompt,category_id,difficulty,...}"}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    className="rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] font-semibold text-white/70 hover:bg-black/15"
                    onClick={() => setImportOpen(true)}
                  >
                    Import JSON
                  </button>
                  <button
                    type="button"
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12px] font-semibold text-white/75 hover:bg-white/8"
                    onClick={() => setSchemaOpen(true)}
                  >
                    Expand
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 px-1 text-[11px] text-white/30">
            Tip: after a roadmap is created, click “Open roadmap” in chat.
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mx-auto flex min-h-dvh max-w-4xl flex-col px-4 py-6">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold text-white/85">
                  {selectedId === "draft" ? "New roadmap" : selectedMeta?.title ?? "Roadmap"}
                </div>
                <div className="mt-0.5 truncate text-[12px] text-white/45">
                  {selectedId === "draft" ? "Chat with AI to generate a roadmap" : "Conversation + sources + open roadmap"}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[12px] font-semibold text-white/75 hover:bg-white/8"
                  onClick={() => setSchemaOpen(true)}
                >
                  Schema
                </button>
                {selectedId !== "draft" ? (
                  <button
                    type="button"
                    className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-3 py-2 text-[12px] font-semibold text-emerald-100/90 hover:bg-emerald-300/15"
                    onClick={() => router.push(`/roadmap/${selectedId}`)}
                  >
                    Open roadmap
                  </button>
                ) : null}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-white/10 p-3 text-sm text-white/65">
              AI generation is optional and uses your paid OpenAI and Gemini accounts when enabled.
              <Link href="/" className="ml-2 underline">Use the local library instead</Link>
            </div>
            <div className="mt-4 flex min-h-0 flex-1 flex-col">
              <AIRoadmapChat
                key={selectedId}
                threadId={selectedId}
                onRoadmapCreated={(meta) => {
                  refresh();
                  setSelectedId(meta.id);
                  setSidebarTab("roadmaps");
                }}
                onOpenSchema={() => setSidebarTab("schema")}
              />
            </div>
          </div>
        </main>
      </div>

      <ImportRoadmapModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(meta) => {
          setImportOpen(false);
          refresh();
          setSelectedId(meta.id);
        }}
      />
      <SchemaModal open={schemaOpen} onClose={() => setSchemaOpen(false)} />
    </div>
  );
}
