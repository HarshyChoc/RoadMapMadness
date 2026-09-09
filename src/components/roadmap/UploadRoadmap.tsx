"use client";

import { useRef, useState } from "react";
import { RoadmapSchema } from "@/lib/roadmap/schema";
import { validateSemantic } from "@/lib/roadmap/validateSemantic";
import { saveRoadmapToLocal, type RoadmapMeta } from "@/lib/roadmap/storage";

export function UploadRoadmap({ onImported }: { onImported: (meta: RoadmapMeta) => void }) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [raw, setRaw] = useState("");

  async function importJson(jsonText: string) {
    setError(null);
    setBusy(true);
    try {
      if (new TextEncoder().encode(jsonText).length > 1024 * 1024) throw new Error("Roadmap must be 1 MiB or smaller.");
      const parsedJson = JSON.parse(jsonText);
      const parsed = RoadmapSchema.safeParse(parsedJson);
      if (!parsed.success) {
        setError("Schema validation failed. Check required fields and types.");
        return;
      }
      validateSemantic(parsed.data);
      const meta = saveRoadmapToLocal(parsed.data);
      onImported(meta);
      setRaw("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[12px] font-semibold tracking-wide text-white/50">Upload Roadmap JSON</div>
          <div className="mt-1 text-[14px] font-semibold text-white/85">Import any topic, same schema</div>
          <div className="mt-1 text-[12px] text-white/45">
            Strict validation: Zod shape checks + semantic DAG/reference checks.
          </div>
        </div>
        <button
          type="button"
          className="shrink-0 rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] font-semibold text-white/75 hover:bg-black/15 disabled:opacity-50"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
        >
          Choose file
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > 1024 * 1024) {
              setError("Roadmap must be 1 MiB or smaller.");
              e.target.value = "";
              return;
            }
            const text = await f.text();
            await importJson(text);
            e.target.value = "";
          }}
        />
      </div>

      <div className="mt-4">
        <div className="text-[10px] font-semibold tracking-wide text-white/40">Or paste JSON</div>
        <textarea
          aria-label="Roadmap JSON"
          className="mt-2 h-36 w-full resize-none rounded-xl border border-white/10 bg-black/10 px-3 py-2 text-[12px] text-white/75 outline-none placeholder:text-white/30 focus:border-white/20"
          placeholder='{"format_id":"roadmap_v1",...}'
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="text-[12px] text-white/45">{error ? `Error: ${error}` : " "}</div>
          <button
            type="button"
            className="rounded-xl border border-white/10 bg-emerald-300/10 px-3 py-2 text-[12px] font-semibold text-emerald-100/90 hover:bg-emerald-300/15 disabled:opacity-50"
            disabled={busy || raw.trim().length === 0}
            onClick={() => importJson(raw)}
          >
            {busy ? "Importing..." : "Import"}
          </button>
        </div>
      </div>
    </div>
  );
}

