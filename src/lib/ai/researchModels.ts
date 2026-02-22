export const GEMINI_RESEARCH_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-2.5-pro",
  "gemini-3-flash-preview",
  "gemini-3-pro-preview",
] as const;

export type GeminiResearchModel = (typeof GEMINI_RESEARCH_MODELS)[number];
