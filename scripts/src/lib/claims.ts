// "Claims" a piece of text makes: numbers (including percent and money), proper nouns and dictionary skill terms.
// The tailoring guard compares the claims of a rewrite with those of the source text.
import common from "../../../references/common-words.json";
import { findTermSpans, findTerms } from "./terms";

const NUMBER = /(\$)?(\d[\d,]*(?:\.\d+)?)\s?(%|percent\b|[kmb]\b|x\b)?/gi;
const NUMBER_WORDS: Record<string, number> = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, million: 1_000_000, billion: 1_000_000_000,
};
const NUMBER_WORD = new RegExp(`\\b(${Object.keys(NUMBER_WORDS).join("|")})\\b(\\s+percent\\b)?`, "gi");
const CAPITALIZED = /(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}.+#&'’-]*/gu;
const WORD = /[\p{L}\p{N}][\p{L}\p{N}.+#&'’-]*/gu;
// A word for the new-term check: letters and digits, inner dots or ampersands ("Node.js", "R&D"), trailing + or #.
const TERM_WORD = /\p{L}[\p{L}\p{N}]*(?:[.&][\p{L}\p{N}]+)*[+#]*/gu;
const INTERNAL_CAPITAL = /\p{Ll}\p{Lu}/u;
const STARTS_CAPITAL = /^\p{Lu}/u;
const MIN_TERM_LENGTH = 2;
const COMMON_WORDS = new Set<string>(common);

const suffixOf = (raw?: string) => (raw ? (raw.toLowerCase() === "percent" ? "%" : raw.toLowerCase()) : "");

/** Normalized number claims such as "42%", "$2m", "1200" and "12" for "twelve". */
export function numbersIn(text: string): string[] {
  const digits = [...text.matchAll(NUMBER)].map((m) => `${m[1] ?? ""}${m[2]!.replace(/,/g, "")}${suffixOf(m[3])}`);
  const words = [...text.matchAll(NUMBER_WORD)].map((m) => `${NUMBER_WORDS[m[1]!.toLowerCase()]}${m[2] ? "%" : ""}`);
  return [...new Set([...digits, ...words])];
}

const maskSpans = (text: string, spans: { start: number; end: number }[]) =>
  spans.reduce((acc, s) => acc.slice(0, s.start) + " ".repeat(s.end - s.start) + acc.slice(s.end), text);

const trimToken = (token: string) => token.replace(/['’]s$/i, "").replace(/[.,;:!?)]+$/, "");

export const wordsIn = (text: string): Set<string> => new Set([...text.matchAll(WORD)].map((m) => trimToken(m[0]).toLowerCase()));

/** Possible base forms of an inflected word ("shipped" gives "ship", "teams" gives "team"), the word itself first. */
function stemsOf(word: string): string[] {
  const out = [word];
  const strip = (suffix: string, add = "") => word.endsWith(suffix) && word.length > suffix.length + 2 && out.push(word.slice(0, -suffix.length) + add);
  strip("ies", "y");
  strip("es");
  strip("s");
  strip("ed");
  strip("ed", "e");
  strip("ing");
  strip("ing", "e");
  strip("ly");
  strip("er");
  strip("ers");
  strip("ment");
  const doubled = /([^aeiou])\1(?:ed|ing|er)$/.exec(word);
  if (doubled) out.push(word.slice(0, word.length - doubled[0].length + 1));
  return out;
}

const isCommonWord = (lower: string) => stemsOf(lower).some((s) => COMMON_WORDS.has(s));

interface WordToken {
  text: string;
  lower: string;
  sentenceInitial: boolean;
}

// Where a sentence (or bullet, or line) starts: the beginning of the text, after .!?: or after a line break.
const SENTENCE_START = /(?:^\s*|[.!?:]\s+|\n\s*)$/;

function wordTokens(text: string): WordToken[] {
  return [...text.matchAll(TERM_WORD)]
    .filter((m) => m[0].length >= MIN_TERM_LENGTH)
    .map((m) => ({ text: m[0], lower: m[0].toLowerCase(), sentenceInitial: SENTENCE_START.test(text.slice(0, m.index)) }));
}

/** A word is a potential name when it has an inner capital (eBay) or a capital that is not just a sentence opener. */
const looksLikeName = (t: WordToken) => INTERNAL_CAPITAL.test(t.text) || (STARTS_CAPITAL.test(t.text) && !(t.sentenceInitial && isCommonWord(t.lower)));

function knownWordSet(text: string): Set<string> {
  const known = new Set<string>();
  for (const token of wordTokens(text)) stemsOf(token.lower).forEach((stem) => known.add(stem));
  return known;
}

export interface ClaimSources {
  /** Text whose numbers, names and words the rewrite may reuse. */
  facts: string;
  /** Text whose skill terms the rewrite may reuse (the whole profile). */
  skills: string;
}
export interface NewClaims {
  numbers: string[];
  /** Names the facts do not contain: capitalized anywhere (sentence openers only when not a common word) or with an inner capital. */
  properNouns: string[];
  /** Other words the facts do not contain and that are not common English words ("amazon"). */
  newTerms: string[];
  skills: string[];
}

const unique = (items: string[]) => [...new Set(items)];

export function newClaims(rewrite: string, sources: ClaimSources): NewClaims {
  const knownNumbers = new Set(numbersIn(sources.facts));
  const knownWords = knownWordSet(sources.facts);
  const knownSkills = new Set(findTerms(sources.skills));
  // Dictionary skills are judged by the skill rule, so they are masked out of the word checks.
  const unknown = wordTokens(maskSpans(rewrite, findTermSpans(rewrite))).filter((t) => !stemsOf(t.lower).some((s) => knownWords.has(s)));
  return {
    numbers: numbersIn(rewrite).filter((n) => !knownNumbers.has(n)),
    properNouns: unique(unknown.filter(looksLikeName).map((t) => t.text)),
    newTerms: unique(unknown.filter((t) => !looksLikeName(t) && !isCommonWord(t.lower)).map((t) => t.text)),
    skills: findTerms(rewrite).filter((t) => !knownSkills.has(t)),
  };
}

// Proper-noun phrases: runs of capitalized words ("Woodgrove Payments"), so a fake employer cannot hide behind real words.
const PRONOUN_I = /^I(?:['’](?:m|ve|d|ll))?$/;
const FUNCTION_WORDS = new Set([
  "at", "in", "on", "my", "our", "your", "the", "this", "that", "these", "those", "when", "while", "with", "for", "from", "as",
  "after", "before", "since", "during", "across", "between", "over", "if", "and", "but", "or", "so", "to", "of", "by", "we", "you",
  "it", "its", "his", "her", "their", "there", "here", "today", "whether", "together", "most", "also", "both", "each", "every",
]);

interface Token {
  text: string;
  start: number;
  end: number;
  sentenceInitial: boolean;
}

function capitalizedTokens(text: string): Token[] {
  return [...text.matchAll(CAPITALIZED)]
    .filter((m) => !PRONOUN_I.test(m[0]))
    .map((m) => ({
      text: trimToken(m[0]),
      start: m.index!,
      end: m.index! + m[0].length,
      sentenceInitial: SENTENCE_START.test(text.slice(0, m.index)),
    }))
    .filter((t) => t.text);
}

/** True when `next` continues the phrase that `prev` is part of: one space apart and no punctuation in between. */
const continues = (text: string, prev: Token, next: Token) => text.slice(prev.end, next.start) === " " && prev.text.length === prev.end - prev.start;

function groupPhrases(text: string, tokens: Token[]): Token[][] {
  const groups: Token[][] = [];
  for (const token of tokens) {
    const last = groups[groups.length - 1];
    if (last && continues(text, last[last.length - 1]!, token)) last.push(token);
    else groups.push([token]);
  }
  return groups;
}

function phraseOf(group: Token[]): string | undefined {
  let words = group;
  while (words[0]?.sentenceInitial && FUNCTION_WORDS.has(words[0].text.toLowerCase())) words = words.slice(1);
  if (words[0]?.sentenceInitial && words.length === 1 && isCommonWord(words[0].text.toLowerCase())) return undefined;
  return words.length ? words.map((t) => t.text).join(" ") : undefined;
}

/** Proper-noun phrases with sentence-initial words kept only when they start a multiword name ("Litware Systems"). */
export function properNounPhrasesIn(text: string): string[] {
  const masked = maskSpans(text, findTermSpans(text));
  const phrases = groupPhrases(masked, capitalizedTokens(masked)).map(phraseOf).filter((p): p is string => Boolean(p));
  return [...new Set(phrases)];
}

const hasSkillTerm = (phrase: string) => findTermSpans(phrase).length > 0;

/** Multiword names that contain a skill word ("Woodgrove Payments"), which the masked scan above would split. */
export function namesWithSkillWords(text: string): string[] {
  const phrases = groupPhrases(text, capitalizedTokens(text)).map(phraseOf).filter((p): p is string => Boolean(p));
  return [...new Set(phrases.filter((p) => p.includes(" ") && hasSkillTerm(p)))];
}
