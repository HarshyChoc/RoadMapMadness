type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

export type OpenAIResponsesCreateBody = Record<string, unknown>;

export type OpenAIResponse = {
  id?: string;
  output_text?: string;
  output?: unknown[];
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
  };
};

export type OpenAIUsage = {
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
};

function asObj(x: unknown): Record<string, unknown> | null {
  if (!x || typeof x !== "object") return null;
  if (Array.isArray(x)) return null;
  return x as Record<string, unknown>;
}

function mustEnv(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export async function openaiResponsesCreate(body: OpenAIResponsesCreateBody): Promise<OpenAIResponse> {
  const apiKey = mustEnv("OPENAI_API_KEY");
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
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
    throw new Error(`OpenAI API error (${res.status}): ${msg}`);
  }
  return (asObj(json) ?? {}) as OpenAIResponse;
}

export function extractWebSearchSources(resp: OpenAIResponse): { url: string }[] {
  const out = Array.isArray(resp.output) ? resp.output : [];
  const sources: { url: string }[] = [];
  for (const item of out) {
    const o = asObj(item);
    if (!o) continue;
    if (o.type !== "web_search_call") continue;
    const action = asObj(o.action);
    const s = action ? action.sources : null;
    if (!Array.isArray(s)) continue;
    for (const src of s) {
      const so = asObj(src);
      const url = so && typeof so.url === "string" ? so.url : "";
      if (url) sources.push({ url });
    }
  }
  return sources;
}

export function extractOutputText(resp: OpenAIResponse): string {
  if (typeof resp.output_text === "string") return resp.output_text;
  const out = Array.isArray(resp.output) ? resp.output : [];
  const chunks: string[] = [];
  for (const item of out) {
    const o = asObj(item);
    if (!o) continue;
    if (o.type !== "message") continue;
    const content = o.content;
    if (!Array.isArray(content)) continue;
    for (const c of content) {
      const co = asObj(c);
      if (co && co.type === "output_text" && typeof co.text === "string") chunks.push(co.text);
    }
  }
  return chunks.join("\n").trim();
}

export function extractFirstFunctionArgs<T = unknown>(resp: OpenAIResponse, fnName: string): T {
  const out = Array.isArray(resp.output) ? resp.output : [];
  for (const item of out) {
    const o = asObj(item);
    if (!o) continue;
    if (o.type !== "function_call") continue;
    if (o.name !== fnName) continue;
    const raw = o.arguments;
    if (typeof raw === "string") return JSON.parse(raw) as T;
    if (raw && typeof raw === "object") return raw as T;
  }
  throw new Error(`No function_call output found for ${fnName}`);
}

export function extractOpenAIUsage(resp: OpenAIResponse): OpenAIUsage {
  const inTok = typeof resp.usage?.input_tokens === "number" ? resp.usage.input_tokens : 0;
  const outTok = typeof resp.usage?.output_tokens === "number" ? resp.usage.output_tokens : 0;
  const total = typeof resp.usage?.total_tokens === "number" ? resp.usage.total_tokens : inTok + outTok;
  return { input_tokens: Math.max(0, inTok), output_tokens: Math.max(0, outTok), total_tokens: Math.max(0, total) };
}

export function stableJsonStringify(v: unknown) {
  const seen = new WeakSet<object>();
  function walk(x: unknown): Json {
    if (typeof x === "undefined") return null;
    if (x === null) return null;
    if (typeof x === "string") return x;
    if (typeof x === "number") return Number.isFinite(x) ? x : null;
    if (typeof x === "boolean") return x;
    if (typeof x === "bigint") return x.toString();
    if (typeof x !== "object") return String(x);
    if (Array.isArray(x)) return x.map((y) => walk(y));
    if (seen.has(x)) return null;
    seen.add(x);
    const keys = Object.keys(x).sort();
    const out: Record<string, Json> = {};
    for (const k of keys) out[k] = walk((x as Record<string, unknown>)[k]);
    return out;
  }
  return JSON.stringify(walk(v));
}
