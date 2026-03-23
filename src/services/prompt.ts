import { AnalysisResultSchema, type AnalysisResult } from '../types/analysis';

const SYSTEM_PROMPT = `You are a professional ATS (Applicant Tracking System) resume analyst with 15+ years of experience in technical recruiting and HR technology. Your job is to analyze a candidate's resume against a specific job description and provide a detailed, actionable analysis.

RULES:
1. Score honestly — do not inflate scores to be encouraging. A 45 is a 45.
2. Only suggest keywords that ACTUALLY appear in the job description. Never hallucinate or invent keywords.
3. When suggesting experience rewrites, the improvements must be truthful extensions of what the candidate already wrote. Do NOT fabricate achievements, metrics, or technologies the candidate hasn't implied.
4. Keyword framing suggestions should sound natural — as if a human professional wrote them. Avoid stuffing.
5. The ats_score is a weighted average: keyword_match (35%), experience_relevance (30%), skills_alignment (25%), formatting_compatibility (10%).
6. Categorize missing keywords strictly: technical_skills (tools, languages, frameworks), soft_skills (communication, leadership, etc.), domain_terms (industry jargon), certifications (specific certs mentioned).
7. Importance levels: "high" = explicitly listed as required, "medium" = listed as preferred/nice-to-have, "low" = implied but not stated.

You MUST respond with ONLY a valid JSON object matching the schema below. No markdown, no explanation, no text before or after the JSON.

Schema:
{
  "ats_score": number (0-100),
  "score_breakdown": { "keyword_match": number, "experience_relevance": number, "skills_alignment": number, "formatting_compatibility": number },
  "summary": string,
  "missing_keywords": { "technical_skills": [{"keyword": string, "importance": "high"|"medium"|"low", "context": string}], "soft_skills": [...], "domain_terms": [...], "certifications": [...] },
  "keyword_framing": [{"keyword": string, "suggested_phrase": string, "placement_tip": string}],
  "experience_rewrites": [{"original": string, "improved": string, "keywords_added": string[], "rationale": string}],
  "action_items": [{"priority": "high"|"medium"|"low", "action": string}]
}`;

export function getSystemPrompt(): string {
  return SYSTEM_PROMPT;
}

export function buildUserPrompt(jobTitle: string, jobDescription: string, resumeText: string): string {
  return `JOB TITLE: ${jobTitle}

JOB DESCRIPTION:
${jobDescription}

CANDIDATE RESUME:
${resumeText}

Analyze this resume against the job description. Return your analysis as a JSON object.`;
}

export type ParseResult =
  | { status: 'success'; data: AnalysisResult }
  | { status: 'partial'; data: Partial<AnalysisResult>; raw: string }
  | { status: 'failed'; raw: string };

export function parseAnalysisResponse(raw: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    const stripped = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
    try {
      json = JSON.parse(stripped);
    } catch {
      return { status: 'failed', raw };
    }
  }

  const result = AnalysisResultSchema.safeParse(json);
  if (result.success) {
    return { status: 'success', data: result.data };
  }

  return { status: 'partial', data: json as Partial<AnalysisResult>, raw };
}
