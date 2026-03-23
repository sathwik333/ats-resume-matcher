import { z } from 'zod';

const KeywordEntrySchema = z.object({
  keyword: z.string(),
  importance: z.enum(['high', 'medium', 'low']),
  context: z.string(),
});

const MissingKeywordsSchema = z.object({
  technical_skills: z.array(KeywordEntrySchema).default([]),
  soft_skills: z.array(KeywordEntrySchema).default([]),
  domain_terms: z.array(KeywordEntrySchema).default([]),
  certifications: z.array(KeywordEntrySchema).default([]),
});

const KeywordFramingSchema = z.object({
  keyword: z.string(),
  suggested_phrase: z.string(),
  placement_tip: z.string(),
});

const ExperienceRewriteSchema = z.object({
  original: z.string(),
  improved: z.string(),
  keywords_added: z.array(z.string()),
  rationale: z.string(),
});

const ActionItemSchema = z.object({
  priority: z.enum(['high', 'medium', 'low']),
  action: z.string(),
});

const ScoreBreakdownSchema = z.object({
  keyword_match: z.number().min(0).max(100),
  experience_relevance: z.number().min(0).max(100),
  skills_alignment: z.number().min(0).max(100),
  formatting_compatibility: z.number().min(0).max(100),
});

export const AnalysisResultSchema = z.object({
  ats_score: z.number().min(0).max(100),
  score_breakdown: ScoreBreakdownSchema,
  summary: z.string(),
  missing_keywords: MissingKeywordsSchema,
  keyword_framing: z.array(KeywordFramingSchema).default([]),
  experience_rewrites: z.array(ExperienceRewriteSchema).default([]),
  action_items: z.array(ActionItemSchema).default([]),
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type KeywordEntry = z.infer<typeof KeywordEntrySchema>;
export type KeywordFraming = z.infer<typeof KeywordFramingSchema>;
export type ExperienceRewrite = z.infer<typeof ExperienceRewriteSchema>;
export type ActionItem = z.infer<typeof ActionItemSchema>;
