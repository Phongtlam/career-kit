/** Every finding id ats-check can emit. references/ats-rules.md documents each one. */
export const ATS_CHECK_IDS = [
  "table", "textbox", "image", "columns", "header-footer", "font-unsafe", "body-size",
  "heading-experience", "heading-education", "heading-skills", "heading-summary",
  "contact-email", "contact-phone", "date-format", "date-missing", "page-count",
  "bullet-long", "bullet-short", "bullet-weak-start", "metrics-low",
] as const;

export type Severity = "blocking" | "warn";
export interface Finding {
  id: string;
  severity: Severity;
  message: string;
  fix: string;
}
export type AtsFormat = "docx" | "pdf" | "txt";
export interface AtsStats {
  format: AtsFormat;
  words: number;
  sections: string[];
  bullets: number;
  bulletsWithNumbers: number;
  metricsRatio: number;
  pages?: number;
  fonts?: string[];
  bodyPt?: number;
}
export interface AtsReport {
  score: number;
  findings: Finding[];
  stats: AtsStats;
}
