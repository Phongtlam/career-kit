// Job-description analysis: which JD terms the profile covers, could surface, or does not have.
import { findTerms } from "./terms";
import type { CareerProfile } from "./profile";

export interface JdReport {
  covered: string[];
  missingButInProfile: string[];
  missingNotInProfile: string[];
}

const REQUIREMENT_HEADING = /requirement|qualification|responsibilit|what you|you will|nice to have|preferred|skills|looking for/i;
const BULLET = /^\s*[-*•]\s+(.*)$/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;
const PHRASE = /[A-Z][A-Za-z0-9.+#'-]*(?:\s+[A-Z][A-Za-z0-9.+#'-]*)+/g;
const SENTENCE_BREAK = /(?<=[.!?])\s+/;
const MARKDOWN_NOISE = /\*\*|__|`|\[([^\]]*)\]\([^)]*\)/g;

export interface JdBullet {
  text: string;
  /** The nearest heading above the bullet ("" before any heading). */
  heading: string;
}

/** Every bullet of a JD in order, with markdown noise removed and its heading attached. */
export function jdBullets(jd: string): JdBullet[] {
  const bullets: JdBullet[] = [];
  let heading = "";
  for (const line of jd.split(/\r?\n/)) {
    const h = HEADING.exec(line);
    if (h) heading = h[1]!.trim();
    const bullet = BULLET.exec(line);
    if (bullet) bullets.push({ text: bullet[1]!.replace(MARKDOWN_NOISE, "$1").trim(), heading });
  }
  return bullets;
}

/** Bullets under requirement-like headings; every bullet when the JD has no such heading. */
function requirementBullets(jd: string): string[] {
  const all = jdBullets(jd);
  const under = all.filter((b) => REQUIREMENT_HEADING.test(b.heading));
  return (under.length ? under : all).map((b) => b.text);
}

function phrasesIn(bullet: string): string[] {
  return bullet.split(SENTENCE_BREAK).flatMap((sentence) => {
    const rest = sentence.replace(/^\S+\s*/, "");
    return [...rest.matchAll(PHRASE)].map((m) => m[0].replace(/[.,;:]+$/, "")).filter((p) => findTerms(p).length === 0);
  });
}

export interface JdTerms {
  dictionary: string[];
  phrases: string[];
}

export function parseJd(jd: string): JdTerms {
  const dictionaryTerms = findTerms(jd);
  const phrases = [...new Set(requirementBullets(jd).flatMap(phrasesIn))].filter((p) => !dictionaryTerms.includes(p));
  return { dictionary: dictionaryTerms, phrases };
}

export const extractJdTerms = (jd: string): string[] => {
  const { dictionary, phrases } = parseJd(jd);
  return [...dictionary, ...phrases];
};

function profileTexts(profile: CareerProfile): { skills: string; body: string } {
  const skills = (profile.skills ?? []).flatMap((g) => g.keywords ?? []).join("\n");
  const body = [
    profile.basics.label, profile.basics.summary,
    ...(profile.work ?? []).flatMap((w) => [w.position, w.summary, ...(w.highlights ?? [])]),
    ...(profile.projects ?? []).flatMap((p) => [p.name, p.description, ...(p.highlights ?? [])]),
  ].filter((s): s is string => Boolean(s)).join("\n");
  return { skills, body };
}

export function compareJd(jd: string, profile: CareerProfile): JdReport {
  const { dictionary, phrases } = parseJd(jd);
  const texts = profileTexts(profile);
  const inSkills = new Set(findTerms(texts.skills));
  const inBody = new Set(findTerms(texts.body));
  const lowerSkills = texts.skills.toLowerCase();
  const lowerBody = texts.body.toLowerCase();
  const report: JdReport = { covered: [], missingButInProfile: [], missingNotInProfile: [] };
  const place = (term: string, skill: boolean, body: boolean) => {
    if (skill) report.covered.push(term);
    else if (body) report.missingButInProfile.push(term);
    else report.missingNotInProfile.push(term);
  };
  for (const term of dictionary) place(term, inSkills.has(term), inBody.has(term));
  for (const phrase of phrases) place(phrase, lowerSkills.includes(phrase.toLowerCase()), lowerBody.includes(phrase.toLowerCase()));
  return report;
}
