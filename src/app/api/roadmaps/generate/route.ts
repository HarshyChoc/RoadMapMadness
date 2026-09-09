import { NextResponse } from "next/server";
import { generateRoadmapFromChat } from "@/lib/ai/roadmapAgent";
import { ZodError } from "zod";
import { GenerateRequestSchema } from "@/lib/ai/request";
import { readJsonBody, RequestError } from "@/lib/http/jsonBody";

export const runtime = "nodejs";
let generating = false;

export async function POST(req: Request) {
  if (process.env.CG_ALLOW_AI_GENERATION !== "true") {
    return NextResponse.json({ ok: false, error: "AI generation is disabled. Use the sample or import JSON. To opt in, configure .env.local as described in the README." }, { status: 503 });
  }
  try {
    const origin = req.headers.get("origin");
    if (origin && origin !== new URL(req.url).origin) throw new RequestError("Cross-origin generation is not allowed.", 403);
    const body = GenerateRequestSchema.parse(await readJsonBody(req, 256 * 1024));
    if (!process.env.OPENAI_API_KEY?.trim() || !process.env.GEMINI_API_KEY?.trim()) {
      throw new RequestError("AI generation requires both OPENAI_API_KEY and GEMINI_API_KEY in .env.local.", 503);
    }
    if (generating) throw new RequestError("A roadmap is already being generated. Wait for it to finish.", 429);
    generating = true;
    try { return NextResponse.json(await generateRoadmapFromChat(body)); }
    finally { generating = false; }
  } catch (e) {
    if (e instanceof RequestError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
    if (e instanceof ZodError) {
      return NextResponse.json({ ok: false, error: e.flatten() }, { status: 400 });
    }
    return NextResponse.json({ ok: false, error: "Generation could not finish. Check provider access, selected models, and account limits before retrying." }, { status: 502 });
  }
}
