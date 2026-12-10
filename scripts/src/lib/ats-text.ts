// Text-level ATS checks. They work on the ordered extraction (docx, pdf) or on plain text, so one rule set covers all formats.
import type { Finding } from "./ats-types";
import {
  groupIntoSections, splitBulletMarker, type ExtractedParagraph, type ExtractedResume, type RawBlock,
} from "./resume-shape";

export const MAX_BULLET_CHARS = 220;
export const MIN_BULLET_CHARS = 30;
export const MIN_METRICS_RATIO = 0.4;
export const MIN_BULLETS_FOR_METRICS = 3;
export const MAX_PAGES = 2;
const EXAMPLE_LENGTH = 50;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE = /(?:\+\d[\d\s().-]{8,}\d|\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})/;
const WEAK_START = /^(responsible for|worked on|helped|assisted (?:with|in)|duties included|tasked with|participated in)\b/i;

const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?";
// A bare year must look like one (19xx or 20xx), so "1000-2000 users" is not a date range.
const YEAR = "(?:19|20)\\d{2}";
const DATE = `(?:${MONTH}\\s+\\d{4}|\\d{1,2}/\\d{4}|${YEAR}-\\d{2}|${YEAR})`;
const OPEN_END = "Present|Current|Now";
const OPEN_END_WORDS = new Set(OPEN_END.toLowerCase().split("|"));
const RANGE = new RegExp(`(?<!\\d)(${DATE})\\s*(?:[–—-]|\\s+to\\s+)\\s*(${DATE}|${OPEN_END})(?!\\d)`, "gi");

const HEADING_PATTERNS = {
  experience: /^((work|professional) )?experience$|^employment( history)?$|^work history$/,
  education: /^education( (and|&) .*)?$/,
  skills: /^((technical|core|key) )?skills( (and|&) .*)?$/,
  summary: /^(professional )?(summary|profile)$|^objective$|^about( me)?$/,
} as const;
type HeadingKey = keyof typeof HEADING_PATTERNS;

const HEADING_RULES: { key: HeadingKey; label: string; severity: Finding["severity"] }[] = [
  { key: "experience", label: "Experience", severity: "blocking" },
  { key: "education", label: "Education", severity: "blocking" },
  { key: "skills", label: "Skills", severity: "blocking" },
  { key: "summary", label: "Summary", severity: "warn" },
];

export interface TextAnalysis {
  findings: Finding[];
  words: number;
  sections: string[];
  bullets: number;
  bulletsWithNumbers: number;
  metricsRatio: number;
}

export function parseTxt(content: string): ExtractedResume {
  const [first, ...rest] = content.split(/\r?\n/).filter((l) => l.trim() !== "");
  const blocks: RawBlock[] = rest.map((line) => ({ ...splitBulletMarker(line), links: [] }));
  const grouped = groupIntoSections(blocks);
  if (first) grouped.preamble.unshift({ text: first.trim(), isBullet: false, links: [] });
  return grouped;
}

const hasDateRange = (text: string) => new RegExp(RANGE.source, "i").test(text);
const isRoleLine = (text: string) => hasDateRange(text) || text.includes(" · ");
const ENDS_SENTENCE = /[.!?]$/;

/**
 * PDF text arrives line by line, and Chrome prints list markers as non-text, so bullets are rebuilt.
 * A section with explicit bullet glyphs: lines after a bullet continue it. A section without glyphs: lines after a
 * dated role line are bullets, and a line continues the previous one unless that one ended a sentence.
 */
export function recoverPdfBullets(resume: ExtractedResume): ExtractedResume {
  const sections = resume.sections.map((section) => {
    const glyphs = section.paragraphs.some((p) => p.isBullet);
    const paragraphs: ExtractedParagraph[] = [];
    let inBullets = false;
    for (const p of section.paragraphs) {
      const prev = paragraphs.at(-1);
      const continues = prev?.isBullet && !p.isBullet && !isRoleLine(p.text) && (glyphs || !ENDS_SENTENCE.test(prev.text));
      if (continues) prev.text = `${prev.text} ${p.text}`;
      else if (!glyphs && inBullets && !p.isBullet && !isRoleLine(p.text)) paragraphs.push({ ...p, isBullet: true });
      else paragraphs.push({ ...p });
      if (!p.isBullet) inBullets = hasDateRange(p.text) ? true : isRoleLine(p.text) ? false : inBullets;
    }
    return { ...section, paragraphs };
  });
  return { ...resume, sections };
}

const allParagraphs = (r: ExtractedResume) => [...r.preamble, ...r.sections.flatMap((s) => s.paragraphs)];
const example = (text: string) => `"${text.length > EXAMPLE_LENGTH ? `${text.slice(0, EXAMPLE_LENGTH)}...` : text}"`;

function headingFindings(resume: ExtractedResume): Finding[] {
  const names = resume.sections.map((s) => s.heading.trim().toLowerCase());
  return HEADING_RULES.filter(({ key }) => !names.some((n) => HEADING_PATTERNS[key].test(n))).map(({ key, label, severity }) => ({
    id: `heading-${key}`,
    severity,
    message: `No standard "${label}" heading found. ATS parsers sort content by section name.`,
    fix: `Add a plain "${label}" heading${severity === "warn" ? " (recommended)" : ""} on its own line.`,
  }));
}

function contactFindings(text: string): Finding[] {
  const out: Finding[] = [];
  if (!EMAIL.test(text)) {
    out.push({
      id: "contact-email", severity: "blocking",
      message: "No email address found in the body text. Recruiters and ATS profiles rely on it.",
      fix: "Put an email address in plain text in the first lines of the body (not in a header or image).",
    });
  }
  if (!PHONE.test(text)) {
    out.push({
      id: "contact-phone", severity: "warn",
      message: "No phone number found in the body text.",
      fix: "Add a phone number to the contact line, or ignore this if you intentionally leave it off.",
    });
  }
  return out;
}

const dateSignature = (token: string): string => {
  if (new RegExp(`^(${OPEN_END})$`, "i").test(token)) return token.toLowerCase();
  if (/^\d{1,2}\/\d{4}$/.test(token)) return "MM/YYYY";
  if (/^\d{4}-\d{2}$/.test(token)) return "YYYY-MM";
  if (/^\d{4}$/.test(token)) return "YYYY";
  const word = /^[A-Za-z]+/.exec(token)?.[0] ?? "";
  return word.length <= 3 && !token.includes(".") ? "Mon YYYY" : "Month YYYY";
};

function dateFindings(resume: ExtractedResume): Finding[] {
  const lines = resume.sections.flatMap((s) => s.paragraphs).filter((p) => !p.isBullet).map((p) => p.text);
  const ranges = lines.flatMap((line) => [...line.matchAll(RANGE)]);
  if (ranges.length === 0) {
    return [{
      id: "date-missing", severity: "warn",
      message: "No date ranges found. ATS parsers compute years of experience from dates.",
      fix: 'Give every role dates such as "Mar 2022 – Present".',
    }];
  }
  const signatures = new Set(ranges.flatMap((m) => [dateSignature(m[1]!), dateSignature(m[2]!)]));
  const formats = [...signatures].filter((s) => !OPEN_END_WORDS.has(s));
  if (formats.length <= 1 && !hasMixedEnd(signatures)) return [];
  return [{
    id: "date-format", severity: "warn",
    message: `Dates use more than one format (${[...signatures].join(", ")}). Mixed formats confuse date parsing.`,
    fix: 'Use one format everywhere, such as "Mar 2022 – Present".',
  }];
}

/** "Present" and "Current" together count as inconsistent. */
const hasMixedEnd = (signatures: Set<string>) => [...OPEN_END_WORDS].filter((w) => signatures.has(w)).length > 1;

function bulletFindings(bullets: string[]): Finding[] {
  const out: Finding[] = [];
  const long = bullets.filter((b) => b.length > MAX_BULLET_CHARS);
  const short = bullets.filter((b) => b.length < MIN_BULLET_CHARS);
  const weak = bullets.filter((b) => WEAK_START.test(b));
  if (long.length) {
    out.push({
      id: "bullet-long", severity: "warn",
      message: `${long.length} bullet(s) run over ${MAX_BULLET_CHARS} characters (more than two lines), for example ${example(long[0]!)}.`,
      fix: "Split long bullets or cut them to one result each.",
    });
  }
  if (short.length) {
    out.push({
      id: "bullet-short", severity: "warn",
      message: `${short.length} bullet(s) are under ${MIN_BULLET_CHARS} characters, for example ${example(short[0]!)}.`,
      fix: "Say what you did and the result, or merge the bullet into a stronger one.",
    });
  }
  if (weak.length) {
    out.push({
      id: "bullet-weak-start", severity: "warn",
      message: `${weak.length} bullet(s) start with a weak phrase such as "Responsible for" or "Worked on", for example ${example(weak[0]!)}.`,
      fix: "Start with an action verb (Led, Built, Cut, Shipped) and state the outcome.",
    });
  }
  return out;
}

function metricsFinding(withNumbers: number, total: number): Finding[] {
  if (total < MIN_BULLETS_FOR_METRICS || withNumbers / total >= MIN_METRICS_RATIO) return [];
  return [{
    id: "metrics-low", severity: "warn",
    message: `Only ${withNumbers} of ${total} bullets contain a number. Quantified results rank and read better.`,
    fix: "Add a real figure (volume, percent, time saved) to bullets where you know it. Never guess one.",
  }];
}

export function analyzeText(resume: ExtractedResume, pages?: number): TextAnalysis {
  const paragraphs = allParagraphs(resume);
  const fullText = paragraphs.map((p) => p.text).join("\n");
  const bullets = paragraphs.filter((p) => p.isBullet).map((p) => p.text);
  const withNumbers = bullets.filter((b) => /\d/.test(b)).length;
  const pageFindings: Finding[] = pages !== undefined && pages > MAX_PAGES
    ? [{
      id: "page-count", severity: "warn",
      message: `The resume is ${pages} pages. Aim for one or two.`,
      fix: "Cut older or less relevant roles and bullets, or switch to the compact preset.",
    }]
    : [];
  return {
    findings: [
      ...headingFindings(resume), ...contactFindings(fullText), ...dateFindings(resume),
      ...pageFindings, ...bulletFindings(bullets), ...metricsFinding(withNumbers, bullets.length),
    ],
    words: fullText.split(/\s+/).filter(Boolean).length,
    sections: resume.sections.map((s) => s.heading),
    bullets: bullets.length,
    bulletsWithNumbers: withNumbers,
    metricsRatio: bullets.length ? Number((withNumbers / bullets.length).toFixed(2)) : 0,
  };
}
