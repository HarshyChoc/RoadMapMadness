import { createHash } from "node:crypto";
import { z } from "zod";
import { GEMINI_RESEARCH_MODELS } from "./researchModels";

export const GenerateRequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(8_000),
  })).min(1).max(40),
  prefs: z.object({
    timeframe: z.string().max(200).optional(),
    hoursPerWeek: z.number().finite().positive().max(168).optional(),
    experienceLevel: z.string().max(500).optional(),
    goalProjects: z.array(z.string().max(500)).max(12).optional(),
    researchModel: z.enum(GEMINI_RESEARCH_MODELS).optional(),
  }).optional(),
}).refine((value) => value.messages.reduce((total, m) => total + m.content.length, 0) <= 50_000, {
  message: "Conversation must be 50,000 characters or shorter.",
});

export function generationCacheKey(request: z.infer<typeof GenerateRequestSchema>) {
  const models = ["CG_CLARIFY_MODEL", "CG_RESEARCH_MODEL", "CG_GENERATE_MODEL", "CG_GEMINI_RESEARCH_MODEL", "CG_GEMINI_PLAN_MODEL", "CG_WEB_SEARCH_ALLOWED_DOMAINS"]
    .map((name) => process.env[name] ?? "");
  // Every character matters: truncation reused results for different requests.
  return createHash("sha256").update(JSON.stringify({ request, models })).digest("hex");
}
