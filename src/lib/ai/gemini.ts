type Json =
  | null
  | boolean
  | number
  | string
  | Json[]
  | {
      [k: string]: Json;
    };

export type GeminiSource = { url: string; title?: string };

export type GeminiGrounding = {
  webSearchQueries: string[];
  sources: GeminiSource[];
};

type GenerateContentResponse = {
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    groundingMetadata?: {
      webSearchQueries?: string[];
      groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
    };
  }>;
};

export type GeminiUsage = {
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
};

function mustEnv(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

function asObj(x: unknown): Record<string, unknown> | null {
  if (!x || typeof x !== "object") return null;
  if (Array.isArray(x)) return null;
  return x as Record<string, unknown>;
}

function extractText(resp: GenerateContentResponse): string {
  const c0 = resp.candidates?.[0];
  const parts = c0?.content?.parts ?? [];
  const chunks: string[] = [];
  for (const p of parts) {
    if (p?.text) chunks.push(p.text);
  }
  return chunks.join("\n").trim();
}

function extractGrounding(resp: GenerateContentResponse): GeminiGrounding {
  const c0 = resp.candidates?.[0];
  const md = c0?.groundingMetadata;
  const queries = Array.isArray(md?.webSearchQueries) ? md!.webSearchQueries!.filter((q) => typeof q === "string") : [];
  const chunks = Array.isArray(md?.groundingChunks) ? md!.groundingChunks! : [];
  const sources: GeminiSource[] = [];
  for (const ch of chunks) {
    const uri = ch?.web?.uri;
    if (typeof uri !== "string" || !uri) continue;
    sources.push({ url: uri, title: typeof ch?.web?.title === "string" ? ch.web.title : undefined });
  }
  return { webSearchQueries: queries, sources };
}

function extractUsage(resp: GenerateContentResponse): GeminiUsage {
  const inTok = typeof resp.usageMetadata?.promptTokenCount === "number" ? resp.usageMetadata.promptTokenCount : 0;
  const outTok =
    typeof resp.usageMetadata?.candidatesTokenCount === "number" ? resp.usageMetadata.candidatesTokenCount : 0;
  const total = typeof resp.usageMetadata?.totalTokenCount === "number" ? resp.usageMetadata.totalTokenCount : inTok + outTok;
  return { input_tokens: Math.max(0, inTok), output_tokens: Math.max(0, outTok), total_tokens: Math.max(0, total) };
}

export async function geminiGenerateContent(opts: {
  model: string;
  contentsText: string;
  systemInstruction?: string;
  tools?: unknown[];
  generationConfig?: Record<string, unknown>;
}): Promise<{ text: string; grounding: GeminiGrounding; usage: GeminiUsage; raw: GenerateContentResponse }> {
  const apiKey = mustEnv("GEMINI_API_KEY");
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(opts.model)}:generateContent`;

  const body: Record<string, unknown> = {
    contents: [{ parts: [{ text: opts.contentsText }] }],
  };

  if (opts.systemInstruction) {
    // REST accepts system_instruction in snake_case.
    body.system_instruction = { parts: [{ text: opts.systemInstruction }] };
  }
  if (opts.tools) body.tools = opts.tools;
  if (opts.generationConfig) body.generationConfig = opts.generationConfig;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "x-goog-api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });

  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const o = asObj(json);
    const err = o ? asObj(o.error) : null;
    const msg =
      (err && typeof err.message === "string" ? err.message : null) ??
      (o && typeof o.error === "string" ? o.error : null) ??
      JSON.stringify(json);
    throw new Error(`Gemini API error (${res.status}): ${msg}`);
  }

  const parsed = (asObj(json) ?? {}) as unknown as GenerateContentResponse;
  return { text: extractText(parsed), grounding: extractGrounding(parsed), usage: extractUsage(parsed), raw: parsed };
}

export function safeJsonParse(text: string): Json {
  try {
    return JSON.parse(text) as Json;
  } catch {
    return null;
  }
}
