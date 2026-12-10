// Skill dictionary matching: finds known skill terms (with aliases) in free text.
// Shared by jd-keywords (JD vs profile) and the tailoring guard (rewrites must not add skills).
import dictionary from "../../../references/skills-dictionary.json";

export interface TermSpan {
  term: string;
  start: number;
  end: number;
}

interface Matcher {
  term: string;
  regex: RegExp;
}

type Entry = string[];
const caseSensitive = new Set<string>(dictionary.caseSensitive);

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");

function matcherFor(term: string, name: string): Matcher {
  const exact = caseSensitive.has(name);
  // Plural "s" only for letter-final names; the lookahead keeps "C" from matching "C++" or "Java" inside "JavaScript".
  const plural = !exact && /[A-Za-z]$/.test(name) ? "s?" : "";
  const pattern = `(?<![A-Za-z0-9])${escapeRegex(name)}${plural}(?![A-Za-z0-9+#])`;
  return { term, regex: new RegExp(pattern, exact ? "g" : "gi") };
}

const MATCHERS: Matcher[] = Object.values(dictionary.categories as Record<string, Entry[]>)
  .flat()
  .flatMap(([term, ...aliases]) => [term!, ...aliases].map((name) => matcherFor(term!, name)));

/** Every dictionary hit in `text`, longest matches winning where spans overlap. */
export function findTermSpans(text: string): TermSpan[] {
  const hits = MATCHERS.flatMap(({ term, regex }) =>
    [...text.matchAll(regex)].map((m) => ({ term, start: m.index!, end: m.index! + m[0].length })),
  );
  hits.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);
  const kept: TermSpan[] = [];
  for (const hit of hits) {
    if (!kept.some((k) => hit.start < k.end && k.start < hit.end)) kept.push(hit);
  }
  return kept.sort((a, b) => a.start - b.start);
}

/** Canonical names of the dictionary terms found in `text`, in order of first appearance. */
export function findTerms(text: string): string[] {
  return [...new Set(findTermSpans(text).map((s) => s.term))];
}
