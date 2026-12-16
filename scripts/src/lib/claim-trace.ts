// Claim tracing for cover letters (pure, string-based and browser-safe; the path-based wrapper is claim-trace-files.ts): every number, proper noun and skill in the letter must appear in the
// candidate's own material (resume text, interview answers). Company and role names of the target job may
// come from the JD; metrics and skills may not. Reuses the tailoring guard's claim extractors.
import { namesWithSkillWords, numbersIn, properNounPhrasesIn, wordsIn } from "./claims";
import { jdBullets } from "./jd";
import { claimableText, parseLetter } from "./letter";
import { findTerms } from "./terms";

export type ClaimKind = "number" | "proper-noun" | "skill";
export type Origin = "resume" | "answers" | "jd";
export interface Claim {
  text: string;
  kind: ClaimKind;
  tracedTo: Origin | null;
}
export interface CoverageItem {
  requirement: string;
  /** The letter addresses this requirement. */
  covered: boolean;
  /** The resume or answers back this requirement (false means an honest gap). */
  supported: boolean;
}
export interface TraceReport {
  ok: boolean;
  claims: Claim[];
  untraced: Claim[];
  coverage?: CoverageItem[];
}
export interface TraceTextOptions {
  /** Already-extracted text of the candidate's resume or profile. */
  sourceTexts: string[];
  /** Interview answers text. */
  answers?: string;
  /** Job description text. */
  jd?: string;
  coverage?: boolean;
}

const REQUIREMENT_HEADING = /requirement|qualification|must have|what you('| wi)ll (bring|need)/i;
const MIN_WORD = 4;
const WORD_OVERLAP = 0.5;
const TERM_OVERLAP = 0.33;
const STOPWORDS = new Set(["with", "that", "this", "from", "have", "will", "your", "and", "the", "for", "are", "our", "you", "plus", "years", "strong", "deep", "experience", "knowledge", "familiarity", "excellent"]);

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ");

interface Texts {
  resume: string;
  answers: string;
  jd: string;
}

const hasNumber = (text: string, n: string) => numbersIn(text).includes(n);
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
// Whole words only: "Intel" must not match inside "intelligence".
const hasPhrase = (text: string, phrase: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(normalize(phrase)).replace(/ /g, "\\s+")}(?![\\p{L}\\p{N}])`, "u").test(normalize(text));
const hasSkill = (text: string, skill: string) => findTerms(text).includes(skill);

function origin(texts: Texts, test: (text: string) => boolean, allowJd: boolean): Origin | null {
  if (test(texts.resume)) return "resume";
  if (test(texts.answers)) return "answers";
  return allowJd && test(texts.jd) ? "jd" : null;
}

const nounClaim = (texts: Texts, p: string): Claim => ({ text: p, kind: "proper-noun", tracedTo: origin(texts, (t) => hasPhrase(t, p), true) });

export function extractClaims(letterBody: string, texts: Texts): Claim[] {
  const text = claimableText(letterBody);
  // A traced name such as "Woodgrove Payments" is one claim: its skill-like word is not a skill claim of its own.
  const names = namesWithSkillWords(text).map((p) => nounClaim(texts, p));
  const traced = names.filter((n) => n.tracedTo !== null).map((n) => n.text);
  // Only a name the candidate's own material backs may absorb its skill-like word; a name seen only in the JD may not.
  const own = names.filter((n) => n.tracedTo === "resume" || n.tracedTo === "answers").map((n) => n.text);
  const inOwnName = (term: string) => own.some((n) => findTerms(n).includes(term));
  // A name the JD gives (target company or role) hides its own occurrences from the skill scan, but a skill word used elsewhere in the letter stays a claim.
  const skillText = traced.reduce((t, n) => t.split(n).join(" "), text);
  const nouns = properNounPhrasesIn(text).filter((p) => !traced.some((n) => n.includes(p))).map((p) => nounClaim(texts, p));
  return [
    ...numbersIn(text).map((n): Claim => ({ text: n, kind: "number", tracedTo: origin(texts, (t) => hasNumber(t, n), false) })),
    ...names,
    ...nouns,
    ...findTerms(skillText).filter((s) => !inOwnName(s)).map((s): Claim => ({ text: s, kind: "skill", tracedTo: origin(texts, (t) => hasSkill(t, s), false) })),
  ];
}

const significantWords = (s: string) => [...wordsIn(s)].filter((w) => w.length >= MIN_WORD && !STOPWORDS.has(w));
const share = (items: string[], inside: (s: string) => boolean) => (items.length ? items.filter(inside).length / items.length : 0);

function addressed(requirement: string, text: string): boolean {
  const terms = findTerms(requirement);
  if (terms.length) return share(terms, (t) => hasSkill(text, t)) >= TERM_OVERLAP;
  const words = wordsIn(text);
  return share(significantWords(requirement), (w) => words.has(w)) >= WORD_OVERLAP;
}

export function coverageOf(jd: string, letterText: string, sourceText: string): CoverageItem[] {
  return jdBullets(jd)
    .filter((b) => REQUIREMENT_HEADING.test(b.heading))
    .map((b) => ({ requirement: b.text, covered: addressed(b.text, letterText), supported: addressed(b.text, sourceText) }));
}

/** Trace a letter given as markdown text against already-extracted source texts. */
export function traceLetterText(letterMarkdown: string, options: TraceTextOptions): TraceReport {
  const { body } = parseLetter(letterMarkdown);
  const texts: Texts = { resume: options.sourceTexts.join("\n"), answers: options.answers ?? "", jd: options.jd ?? "" };
  const claims = extractClaims(body, texts);
  const untraced = claims.filter((c) => c.tracedTo === null);
  const report: TraceReport = { ok: untraced.length === 0, claims, untraced };
  if (options.coverage) report.coverage = coverageOf(texts.jd, claimableText(body), `${texts.resume}\n${texts.answers}`);
  return report;
}
