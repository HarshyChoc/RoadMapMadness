import { NextResponse } from "next/server";
import { RoadmapSchema } from "@/lib/roadmap/schema";
import { validateSemantic } from "@/lib/roadmap/validateSemantic";
import { readJsonBody, RequestError } from "@/lib/http/jsonBody";

export async function POST(req: Request) {
  let body: unknown;
  try { body = await readJsonBody(req, 1024 * 1024); }
  catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof RequestError ? error.message : "Could not read request." }, { status: error instanceof RequestError ? error.status : 400 });
  }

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
