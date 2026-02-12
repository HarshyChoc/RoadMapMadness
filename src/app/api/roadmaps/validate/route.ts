import { NextResponse } from "next/server";
import { RoadmapSchema } from "@/lib/roadmap/schema";
import { validateSemantic } from "@/lib/roadmap/validateSemantic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });

  const parsed = RoadmapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    validateSemantic(parsed.data);
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }

  return NextResponse.json({ ok: true, roadmap: parsed.data });
}

