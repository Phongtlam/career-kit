// Result types shared by the seo-audit checks.
export type Status = "pass" | "warn" | "fail";

export interface AuditItem {
  /** Stable check id, for example `page.canonical`. */
  id: string;
  /** `site` for whole-site checks, else the page path the item is about. */
  scope: string;
  status: Status;
  message: string;
  /** What was seen: values, counts, status codes. */
  evidence?: string;
  /** What to change; present on every warn and fail. */
  fix?: string;
}

export interface AuditReport {
  ok: boolean;
  url: string;
  /** Origin the pages declare for themselves (canonical, sitemap); differs from `url` when a local build is audited. */
  siteOrigin: string;
  pages: string[];
  summary: Record<Status, number>;
  items: AuditItem[];
}

export const SITE_SCOPE = "site";

export const MAX_EVIDENCE = 200;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g;

/** Evidence quotes text from the audited site, which is untrusted: control characters and newlines become spaces and the length is capped. */
export function sanitizeEvidence(text: string): string {
  const flat = text.replace(CONTROL_CHARS, " ").trim();
  return flat.length > MAX_EVIDENCE ? `${flat.slice(0, MAX_EVIDENCE)}...` : flat;
}

export function item(id: string, scope: string, status: Status, message: string, evidence?: string, fix?: string): AuditItem {
  return { id, scope, status, message, ...(evidence === undefined ? {} : { evidence: sanitizeEvidence(evidence) }), ...(status === "pass" || fix === undefined ? {} : { fix }) };
}
export const pass = (id: string, scope: string, message: string, evidence?: string): AuditItem => item(id, scope, "pass", message, evidence);
export const judge = (ok: boolean, failStatus: Status, id: string, scope: string, message: string, evidence: string | undefined, fix: string): AuditItem =>
  item(id, scope, ok ? "pass" : failStatus, message, evidence, fix);

export const summarize = (items: AuditItem[]): Record<Status, number> => {
  const summary: Record<Status, number> = { pass: 0, warn: 0, fail: 0 };
  for (const i of items) summary[i.status] += 1;
  return summary;
};
