import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import type { AnalysisResult } from '../types/analysis';

export async function copyAnalysisToClipboard(data: AnalysisResult): Promise<void> {
  const md = formatAnalysisMarkdown(data);
  await writeText(md);
}

function formatAnalysisMarkdown(data: AnalysisResult): string {
  const lines: string[] = [];

  lines.push('# ATS Resume Analysis');
  lines.push('');
  lines.push(`## ATS Score: ${data.ats_score}/100`);
  lines.push('');
  lines.push(`**Summary:** ${data.summary}`);
  lines.push('');
  lines.push('### Score Breakdown');
  lines.push(`- Keyword Match: ${data.score_breakdown.keyword_match}/100`);
  lines.push(`- Experience Relevance: ${data.score_breakdown.experience_relevance}/100`);
  lines.push(`- Skills Alignment: ${data.score_breakdown.skills_alignment}/100`);
  lines.push(`- Formatting: ${data.score_breakdown.formatting_compatibility}/100`);
  lines.push('');

  lines.push('## Missing Keywords');
  const categories = [
    ['Technical Skills', data.missing_keywords.technical_skills],
    ['Soft Skills', data.missing_keywords.soft_skills],
    ['Domain Terms', data.missing_keywords.domain_terms],
    ['Certifications', data.missing_keywords.certifications],
  ] as const;
  for (const [label, keywords] of categories) {
    if (keywords.length > 0) {
      lines.push('');
      lines.push(`### ${label}`);
      for (const kw of keywords) {
        lines.push(`- **${kw.keyword}** (${kw.importance}) — ${kw.context}`);
      }
    }
  }
  lines.push('');

  if (data.keyword_framing.length > 0) {
    lines.push('## Keyword Framing Suggestions');
    for (const kf of data.keyword_framing) {
      lines.push('');
      lines.push(`### ${kf.keyword}`);
      lines.push(`> ${kf.suggested_phrase}`);
      lines.push(`*Placement: ${kf.placement_tip}*`);
    }
    lines.push('');
  }

  if (data.experience_rewrites.length > 0) {
    lines.push('## Experience Rewrite Suggestions');
    for (const er of data.experience_rewrites) {
      lines.push('');
      lines.push('### Original');
      lines.push(`> ${er.original}`);
      lines.push('');
      lines.push('### Improved');
      lines.push(`> ${er.improved}`);
      lines.push(`*Keywords added: ${er.keywords_added.join(', ')}*`);
      lines.push(`*Why: ${er.rationale}*`);
    }
    lines.push('');
  }

  if (data.action_items.length > 0) {
    lines.push('## Action Items');
    data.action_items.forEach((item, i) => {
      lines.push(`${i + 1}. [${item.priority.toUpperCase()}] ${item.action}`);
    });
  }

  return lines.join('\n');
}
