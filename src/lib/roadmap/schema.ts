import { z } from "zod";

export const DifficultySchema = z.enum(["Easy", "Medium", "Hard"]);

export const CategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(""),
  prereq_category_ids: z.array(z.string().min(1)).default([]),
});

export const EdgeSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  reason: z.string().default(""),
});

export const ProblemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  prompt: z.string().min(1),
  category_id: z.string().min(1),
  difficulty: DifficultySchema,
  skills: z.array(z.string().min(1)).default([]),
  prereq_problem_ids: z.array(z.string().min(1)).default([]),
  common_mistakes: z.array(z.string().min(1)).default([]),
  answer_format: z.string().default(""),
  why_this_matters: z.string().default(""),
  how_to_steps: z.array(z.string()).default([]),
});

// Canonical, domain-agnostic schema: any topic works as long as it fits this shape.
export const RoadmapSchema = z.object({
  format_id: z.literal("roadmap_v1").default("roadmap_v1"),
  format_version: z.literal(1).default(1),

  title: z.string().min(1),
  target_user: z.unknown().optional(),

  roadmap: z.object({
    categories: z.array(CategorySchema).min(1),
    edges: z.array(EdgeSchema).default([]),
    recommended_path: z.array(z.string().min(1)).default([]),
  }),

  problems: z.array(ProblemSchema).default([]),
  coverage_checklist: z.record(z.string(), z.array(z.string())).optional(),
});

export type Difficulty = z.infer<typeof DifficultySchema>;
export type Category = z.infer<typeof CategorySchema>;
export type RoadmapEdge = z.infer<typeof EdgeSchema>;
export type Problem = z.infer<typeof ProblemSchema>;
export type RoadmapData = z.infer<typeof RoadmapSchema>;

