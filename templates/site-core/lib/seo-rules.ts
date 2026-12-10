// Rules about the agent-facing files that the site's own tests and the seo-audit script both apply, so they cannot drift apart.

const H1_LINE = /^# \S/;
const SUMMARY_LINE = /^> \S/;

export interface LlmsFormat {
  firstLine: string;
  hasH1: boolean;
  hasSummary: boolean;
  /** llmstxt.org: an H1 first, then a `> ` summary (the summary is optional for llms-full.txt). */
  ok: boolean;
}

/** Checks the llmstxt.org shape: the first non-empty line is an H1 and, when `requireSummary`, a `> ` summary line exists. */
export function llmsFormat(text: string, requireSummary: boolean): LlmsFormat {
  const lines = text.split(/\r?\n/);
  const firstLine = lines.find((line) => line.trim() !== "") ?? "";
  const hasH1 = H1_LINE.test(firstLine);
  const hasSummary = lines.some((line) => SUMMARY_LINE.test(line));
  return { firstLine, hasH1, hasSummary, ok: hasH1 && (hasSummary || !requireSummary) };
}
