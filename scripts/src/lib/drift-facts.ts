// Facts a document states about a person, from JSON Resume data (profile, site data, /resume.json) or from a resume file.
// Drift compares the facts of the (privacy-filtered) profile with the facts of each source.
import type { ExtractedParagraph, ExtractedResume } from "./resume-shape";
import { OPEN_WORDS_PATTERN, compactKey, urlKey } from "./drift-norm";

export type ScalarKey = "name" | "label" | "summary" | "email" | "phone" | "address" | "postalCode" | "city" | "region";
export const SCALAR_PATHS: Record<ScalarKey, string> = {
  name: "/basics/name",
  label: "/basics/label",
  summary: "/basics/summary",
  email: "/basics/email",
  phone: "/basics/phone",
  address: "/basics/location/address",
  postalCode: "/basics/location/postalCode",
  city: "/basics/location/city",
  region: "/basics/location/region",
};
export const SCALAR_KEYS = Object.keys(SCALAR_PATHS) as ScalarKey[];

export interface UrlFact {
  path: string;
  value: string;
}
export interface WorkFact {
  company: string;
  position?: string;
  start?: string;
  end?: string;
  /** The company and position could not be split out of a line of text: match by containment in `text`. */
  loose: boolean;
  /** Counts as an entry of its own when nothing matches it (a resume line without dates may be a wrapped sentence). */
  standalone: boolean;
  text: string;
  /** False for a resume line with no readable date range: its dates are unknown, not different. */
  dated?: boolean;
  /** The same line read the other way round (position before company), tried when the first reading does not match. */
  swapped?: { company: string; position: string };
}
export interface EducationFact {
  institution: string;
  degree?: string;
  start?: string;
  end?: string;
  loose: boolean;
  standalone: boolean;
  text: string;
  dated?: boolean;
}
export interface ProjectFact {
  name: string;
  loose: boolean;
  standalone: boolean;
  text: string;
}
export interface SkillFact {
  name: string;
  keywords: string[];
}
export interface Facts {
  scalars: Partial<Record<ScalarKey, string>>;
  /** The scalar facts this source can state (a resume has no street address). */
  covered: ReadonlySet<ScalarKey>;
  urls: UrlFact[];
  /** Urls the source states beyond the profile's count as drift (structured data only). */
  urlExtras: boolean;
  work: WorkFact[];
  education: EducationFact[];
  skills: SkillFact[];
  projects: ProjectFact[];
  /** False for a resume without a Projects section (the section is optional). */
  coversProjects: boolean;
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => v !== null && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() !== "" ? v.trim() : undefined);
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.filter(isObject) : []);

function structuredUrls(basics: Json): UrlFact[] {
  const urls: UrlFact[] = [];
  const top = str(basics["url"]);
  if (top) urls.push({ path: "/basics/url", value: top });
  list(basics["profiles"]).forEach((p, i) => {
    const url = str(p["url"]);
    if (url) urls.push({ path: `/basics/profiles/${i}/url`, value: url });
  });
  return urls;
}

function structuredScalars(basics: Json): Partial<Record<ScalarKey, string>> {
  const location = isObject(basics["location"]) ? basics["location"] : {};
  return {
    name: str(basics["name"]),
    label: str(basics["label"]),
    summary: str(basics["summary"]),
    email: str(basics["email"]),
    phone: str(basics["phone"]),
    address: str(location["address"]),
    postalCode: str(location["postalCode"]),
    city: str(location["city"]),
    region: str(location["region"]),
  };
}

const degreeOf = (e: Json): string | undefined => [str(e["studyType"]), str(e["area"])].filter(Boolean).join(" ") || undefined;

/** Facts of JSON Resume shaped data. Throws when it is not an object with a basics object. */
export function structuredFacts(input: unknown): Facts {
  if (!isObject(input) || !isObject(input["basics"])) throw new Error("not JSON Resume shaped: expected an object with basics");
  const basics = input["basics"];
  const exact = { loose: false, standalone: true };
  return {
    scalars: structuredScalars(basics),
    covered: new Set(SCALAR_KEYS),
    urls: structuredUrls(basics),
    urlExtras: true,
    work: list(input["work"]).map((w) => ({ company: str(w["name"]) ?? str(w["company"]) ?? "", position: str(w["position"]), start: str(w["startDate"]), end: str(w["endDate"]), text: str(w["name"]) ?? "", ...exact })),
    education: list(input["education"]).map((e) => ({ institution: str(e["institution"]) ?? "", degree: degreeOf(e), start: str(e["startDate"]), end: str(e["endDate"]), text: str(e["institution"]) ?? "", ...exact })),
    skills: list(input["skills"]).map((s) => ({ name: str(s["name"]) ?? "", keywords: (Array.isArray(s["keywords"]) ? s["keywords"] : []).map(str).filter((k): k is string => k !== undefined) })),
    projects: list(input["projects"]).map((p) => ({ name: str(p["name"]) ?? "", text: str(p["name"]) ?? "", ...exact })),
    coversProjects: true,
  };
}

// ---- Resume files ----

const DATE = String.raw`(?:\p{L}{3,10}\.?\s+\d{4}|\d{4}-\d{2}(?:-\d{2})?|\d{1,2}/\d{4}|\d{4})`;
const RANGE = new RegExp(`(${DATE})\\s*(?:[–—-]|\\bto\\b)\\s*(${DATE}|${OPEN_WORDS_PATTERN})\\s*$`, "iu");
const PARTS = /\s+[·•|–—-]\s+/;
const TRAILING_SEPARATORS = /[\s|·•–—-]+$/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /\+?\d[\d\s().-]{5,}\d/;
const MIN_PHONE_DIGITS = 7;

const SECTION_PATTERNS = {
  summary: /summary|profile|objective|about/,
  work: /experience|employment|work history/,
  education: /education/,
  skills: /skills|technolog|expertise/,
  projects: /project/,
} as const;
type SectionKey = keyof typeof SECTION_PATTERNS;

function findSection(doc: ExtractedResume, key: SectionKey): ExtractedParagraph[] | undefined {
  return doc.sections.find((s) => SECTION_PATTERNS[key].test(s.heading.toLowerCase()))?.paragraphs;
}

interface Line {
  parts: string[];
  text: string;
  start?: string;
  end?: string;
  hasDates: boolean;
}

/** Splits "Company · Position · Domain | Jan 2020 – Present" into its parts and dates. */
function parseLine(raw: string): Line {
  const range = RANGE.exec(raw);
  const body = (range ? raw.slice(0, range.index) : raw).replace(TRAILING_SEPARATORS, "").trim();
  return { parts: body.split(PARTS).map((p) => p.trim()).filter(Boolean), text: body, start: range?.[1], end: range?.[2], hasDates: range !== null };
}

const MAX_COMPANY_LINE = 80;
const SENTENCE_END = /[.!?:;,]$/;

/** An undated heading line directly followed by a dated line is one entry split over two lines ("Company" then "Position | dates"). */
function mergeSplitEntries(lines: Line[]): Line[] {
  const merged: Line[] = [];
  for (const line of lines) {
    const before = merged.at(-1);
    const splitHeading = before && !before.hasDates && line.hasDates && before.text.length <= MAX_COMPANY_LINE && !SENTENCE_END.test(before.text);
    if (splitHeading) merged[merged.length - 1] = { ...line, parts: [...before.parts, ...line.parts], text: `${before.text} ${line.text}` };
    else merged.push(line);
  }
  return merged;
}

/** Entry lines in document order; a bullet between two lines keeps them apart. */
function roleLines(paragraphs: ExtractedParagraph[] | undefined): Line[] {
  const groups: Line[][] = [[]];
  for (const p of paragraphs ?? []) {
    if (p.isBullet) groups.push([]);
    else groups.at(-1)!.push(parseLine(p.text));
  }
  return groups.flatMap(mergeSplitEntries);
}

function resumeWork(paragraphs: ExtractedParagraph[] | undefined): WorkFact[] {
  return roleLines(paragraphs).map((l) => {
    const [first, second] = l.parts;
    const swapped = first && second ? { company: second, position: first } : undefined;
    return { company: first ?? l.text, position: second, start: l.start, end: l.end, loose: l.parts.length < 2, standalone: l.hasDates, text: l.text, dated: l.hasDates, swapped };
  });
}

function resumeEducation(paragraphs: ExtractedParagraph[] | undefined): EducationFact[] {
  return roleLines(paragraphs).map((l) => ({ institution: l.parts[0] ?? l.text, degree: l.parts[1], start: l.start, end: l.end, loose: l.parts.length < 2, standalone: true, text: l.text, dated: l.hasDates }));
}

function resumeSkills(paragraphs: ExtractedParagraph[] | undefined): SkillFact[] {
  return (paragraphs ?? []).map((p) => {
    const colon = p.text.indexOf(":");
    const name = colon === -1 ? "" : p.text.slice(0, colon).trim();
    const keywords = (colon === -1 ? p.text : p.text.slice(colon + 1)).split(/[,;|•·]/).map((k) => k.trim()).filter(Boolean);
    return { name, keywords };
  });
}

function resumeProjects(paragraphs: ExtractedParagraph[] | undefined, expected: Facts): ProjectFact[] {
  const names = expected.projects.map((p) => compactKey(p.name));
  return roleLines(paragraphs)
    .filter((l) => l.hasDates || l.parts.length > 1 || names.some((n) => compactKey(l.text) === n))
    .map((l) => ({ name: l.parts[0] ?? l.text, loose: false, standalone: true, text: l.text }));
}

const paragraphsText = (ps: ExtractedParagraph[]) => ps.map((p) => p.text).join("\n");

const URL_SPLIT = /[\s|·•,;<>()[\]"']+/;
const TOKEN_TAIL = /[.:;!?]+$/;

/** The header's words and link targets reduced to url keys; a profile url counts as present only when one of them equals it. */
function resumeUrls(doc: ExtractedResume, expected: Facts): UrlFact[] {
  const corpus = doc.preamble.flatMap((p) => [p.text, ...p.links.map((l) => l.href)]).join("\n");
  const keys = new Set(corpus.split(URL_SPLIT).map((token) => urlKey(token.replace(TOKEN_TAIL, ""))).filter(Boolean));
  return expected.urls.filter((u) => keys.has(urlKey(u.value))).map((u) => ({ ...u }));
}

const COUNTRIES = new Set(["united states", "usa", "united kingdom", "uk", "canada", "germany", "france", "spain", "portugal", "netherlands", "italy", "australia", "ireland", "india", "brazil", "mexico", "sweden", "switzerland", "austria", "belgium"]);
const CITY_REGION = /^[\p{L}.' -]+,\s*[A-Za-z]{2}$/u;

/** "Springfield, CA", "Berlin, Germany" or the profile's own city: a place, not a headline. */
function looksLikeLocation(text: string, expected: Facts): boolean {
  const city = expected.scalars.city;
  if (city && compactKey(text).includes(compactKey(city))) return true;
  const last = text.split(",").at(-1)?.trim().toLowerCase() ?? "";
  return CITY_REGION.test(text.trim()) || (text.includes(",") && COUNTRIES.has(last));
}

function resumeScalars(doc: ExtractedResume, expected: Facts, summary: ExtractedParagraph[] | undefined): Partial<Record<ScalarKey, string>> {
  const [first, second] = doc.preamble;
  const header = paragraphsText(doc.preamble);
  const candidate = second && !EMAIL.test(second.text) && !second.text.includes("|") && !second.text.includes("·") && !looksLikeLocation(second.text, expected) ? second.text : undefined;
  const phone = PHONE.exec(doc.preamble.slice(1).map((p) => p.text).filter((t) => !/\w\.\w+\//.test(t)).join("\n"));
  const present = (value: string | undefined) => (value && compactKey(header).includes(compactKey(value)) ? value : undefined);
  return {
    name: first?.text,
    label: candidate,
    summary: summary && summary.length ? paragraphsText(summary).replace(/\n/g, " ") : undefined,
    email: EMAIL.exec(header)?.[0],
    phone: phone && phone[0].replace(/\D/g, "").length >= MIN_PHONE_DIGITS ? phone[0].trim() : undefined,
    city: present(expected.scalars.city),
    region: present(expected.scalars.region),
  };
}

const RESUME_COVERED: ReadonlySet<ScalarKey> = new Set<ScalarKey>(["name", "label", "summary", "email", "phone", "city", "region"]);

/** Facts of a resume file. `expected` (the profile's facts) tells where to look for the city, region and links. */
export function resumeFacts(doc: ExtractedResume, expected: Facts): Facts {
  const projects = findSection(doc, "projects");
  return {
    scalars: resumeScalars(doc, expected, findSection(doc, "summary")),
    covered: RESUME_COVERED,
    urls: resumeUrls(doc, expected),
    urlExtras: false,
    work: resumeWork(findSection(doc, "work")),
    education: resumeEducation(findSection(doc, "education")),
    skills: resumeSkills(findSection(doc, "skills")),
    projects: resumeProjects(projects, expected),
    coversProjects: projects !== undefined,
  };
}
