// Drift: facts the career profile states that a resume, the site data or the live /resume.json do not (missing),
// states beyond the profile (extra), or states differently (different). The profile is filtered for the source's privacy
// surface first, so a field the profile hides there is neither required nor tolerated (a hidden phone that shows up is extra).
import { compactKey, companyKey, normalizeDate, normalizeEnd, samePhone, sameDate, urlKey } from "./drift-norm";
import { SCALAR_KEYS, SCALAR_PATHS, structuredFacts, resumeFacts, type EducationFact, type Facts, type ScalarKey, type WorkFact } from "./drift-facts";
import { privacyFilter, type Surface } from "./privacy";
import type { CareerProfile } from "./profile";
import type { ExtractedResume } from "./resume-shape";

export const SOURCES = ["resume", "site-data", "site-url"] as const;
export type DriftSource = (typeof SOURCES)[number];
export type DriftKind = "missing" | "extra" | "different";
export interface DriftItem {
  source: DriftSource;
  kind: DriftKind;
  /** JSON pointer into the profile; for an extra fact, the position of the fact in the source's own list. */
  path: string;
  profileValue: unknown;
  sourceValue: unknown;
}
export interface DriftReport {
  ok: boolean;
  sources: DriftSource[];
  summary: Record<DriftKind, number>;
  items: DriftItem[];
}
export type DriftInput =
  | { source: "resume"; surface: Extract<Surface, "resume" | "pdf">; doc: ExtractedResume }
  | { source: "site-data" | "site-url"; surface: Extract<Surface, "site" | "resumeJson">; data: unknown };

const KIND_RANK: Record<DriftKind, number> = { different: 0, missing: 1, extra: 2 };
const OPEN = "open";

const clean = (value: Record<string, string | undefined>): Record<string, string> =>
  Object.fromEntries(Object.entries(value).filter((e): e is [string, string] => e[1] !== undefined));
const workValue = (w: WorkFact) => clean({ company: w.company, position: w.position, startDate: w.start, endDate: w.end });
const eduValue = (e: EducationFact) => clean({ institution: e.institution, degree: e.degree, startDate: e.start, endDate: e.end });

// ---- Pairing ----

interface Pairing {
  pairs: { e: number; a: number; pass: number }[];
  missing: number[];
  extra: number[];
}

/** Pairs expected and actual entries pass by pass: a stricter test claims entries before a looser one. Order-stable. */
function pairUp<E, A>(expected: E[], actual: A[], passes: ((e: E, a: A) => boolean)[]): Pairing {
  const claimedE = new Set<number>();
  const claimedA = new Set<number>();
  const pairs: Pairing["pairs"] = [];
  passes.forEach((test, pass) => {
    expected.forEach((e, ei) => {
      if (claimedE.has(ei)) return;
      const ai = actual.findIndex((a, i) => !claimedA.has(i) && test(e, a));
      if (ai === -1) return;
      claimedE.add(ei);
      claimedA.add(ai);
      pairs.push({ e: ei, a: ai, pass });
    });
  });
  return {
    pairs,
    missing: expected.map((_, i) => i).filter((i) => !claimedE.has(i)),
    extra: actual.map((_, i) => i).filter((i) => !claimedA.has(i)),
  };
}

const named = (e: string, a: { text: string; loose: boolean }, key: (v: string) => string, actualName: string): boolean => {
  const wanted = key(e);
  return wanted !== "" && (key(actualName) === wanted || (a.loose && compactKey(a.text).includes(wanted)));
};
const companyOnly = (e: WorkFact, a: WorkFact) => named(e.company, a, companyKey, a.company);
const positionOnly = (e: WorkFact, a: WorkFact) =>
  !e.position || (a.position ? compactKey(a.position) === compactKey(e.position) : compactKey(a.text).includes(compactKey(e.position)));
/** A resume line may name the position first: the swapped reading is tried when the plain one does not name the company. */
const readings = (a: WorkFact): WorkFact[] => (a.swapped ? [a, { ...a, ...a.swapped }] : [a]);
const reading = (e: WorkFact, a: WorkFact): WorkFact => readings(a).find((r) => companyOnly(e, r) && positionOnly(e, r)) ?? readings(a).find((r) => companyOnly(e, r)) ?? a;
const companyMatch = (e: WorkFact, a: WorkFact) => readings(a).some((r) => companyOnly(e, r));
const positionMatch = (e: WorkFact, a: WorkFact) => positionOnly(e, reading(e, a));
const startsAlike = (e: WorkFact, a: WorkFact) => sameDate(normalizeDate(e.start), normalizeDate(a.start));
const degreeMatch = (e: EducationFact, a: EducationFact) => {
  if (!e.degree) return true;
  const wanted = compactKey(e.degree);
  return a.degree ? compactKey(a.degree) === wanted : compactKey(a.text).includes(wanted);
};

// ---- Comparison, one section at a time ----

type Emit = (kind: DriftKind, path: string, profileValue: unknown, sourceValue: unknown) => void;

function dateDifferences(e: { start?: string; end?: string }, a: { start?: string; end?: string; dated?: boolean }, base: string, emit: Emit) {
  if (a.dated === false) return;
  if (!sameDate(normalizeDate(e.start), normalizeDate(a.start))) emit("different", `${base}/startDate`, e.start ?? null, a.start ?? null);
  if (!sameDate(normalizeEnd(e.end), normalizeEnd(a.end))) emit("different", `${base}/endDate`, e.end ?? OPEN, a.end ?? OPEN);
}

function compareWork(expected: Facts, actual: Facts, emit: Emit) {
  const p = pairUp(expected.work, actual.work, [
    (e, a) => companyMatch(e, a) && positionMatch(e, a) && startsAlike(e, a),
    (e, a) => companyMatch(e, a) && positionMatch(e, a),
    (e, a) => companyMatch(e, a) && startsAlike(e, a),
    companyMatch,
  ]);
  for (const { e, a, pass } of p.pairs) {
    const want = expected.work[e]!;
    const got = reading(want, actual.work[a]!);
    if (pass > 1 && !positionMatch(want, got)) emit("different", `/work/${e}/position`, want.position ?? null, got.position ?? null);
    dateDifferences(want, got, `/work/${e}`, emit);
  }
  for (const e of p.missing) emit("missing", `/work/${e}`, workValue(expected.work[e]!), null);
  for (const a of p.extra.filter((i) => actual.work[i]!.standalone)) emit("extra", `/work/${a}`, null, workValue(actual.work[a]!));
}

function compareEducation(expected: Facts, actual: Facts, emit: Emit) {
  const p = pairUp(expected.education, actual.education, [
    (e, a) => named(e.institution, a, companyKey, a.institution) && degreeMatch(e, a),
    (e, a) => named(e.institution, a, companyKey, a.institution),
  ]);
  for (const { e, a } of p.pairs) {
    const [want, got] = [expected.education[e]!, actual.education[a]!];
    if (!degreeMatch(want, got)) emit("different", `/education/${e}/degree`, want.degree ?? null, got.degree ?? null);
    dateDifferences(want, got, `/education/${e}`, emit);
  }
  for (const e of p.missing) emit("missing", `/education/${e}`, eduValue(expected.education[e]!), null);
  for (const a of p.extra.filter((i) => actual.education[i]!.standalone)) emit("extra", `/education/${a}`, null, eduValue(actual.education[a]!));
}

const keywordKey = (keyword: string) => compactKey(keyword);

function compareSkills(expected: Facts, actual: Facts, emit: Emit) {
  if (expected.skills.length > 0 && actual.skills.every((s) => s.keywords.length === 0)) {
    emit("missing", "/skills", expected.skills.map((s) => s.name), null);
    return;
  }
  const have = new Set(actual.skills.flatMap((s) => s.keywords.map(keywordKey)));
  const want = new Set(expected.skills.flatMap((s) => s.keywords.map(keywordKey)));
  expected.skills.forEach((group, gi) =>
    group.keywords.forEach((k, ki) => {
      if (!have.has(keywordKey(k))) emit("missing", `/skills/${gi}/keywords/${ki}`, k, null);
    }),
  );
  actual.skills.forEach((group, gi) =>
    group.keywords.forEach((k, ki) => {
      if (!want.has(keywordKey(k))) emit("extra", `/skills/${gi}/keywords/${ki}`, null, k);
    }),
  );
}

function compareProjects(expected: Facts, actual: Facts, emit: Emit) {
  if (!actual.coversProjects) return;
  const p = pairUp(expected.projects, actual.projects, [(e, a) => named(e.name, a, compactKey, a.name)]);
  for (const e of p.missing) emit("missing", `/projects/${e}`, expected.projects[e]!.name, null);
  for (const a of p.extra.filter((i) => actual.projects[i]!.standalone)) emit("extra", `/projects/${a}`, null, actual.projects[a]!.name);
}

function sameScalar(key: ScalarKey, a: string, b: string): boolean {
  if (key === "phone") return samePhone(a, b);
  if (key === "email") return a.toLowerCase() === b.toLowerCase();
  return compactKey(a) === compactKey(b);
}

function compareScalars(expected: Facts, actual: Facts, emit: Emit) {
  for (const key of SCALAR_KEYS.filter((k) => actual.covered.has(k))) {
    const [want, got] = [expected.scalars[key], actual.scalars[key]];
    const path = SCALAR_PATHS[key];
    if (want && !got) emit("missing", path, want, null);
    else if (!want && got) emit("extra", path, null, got);
    else if (want && got && !sameScalar(key, want, got)) emit("different", path, want, got);
  }
}

function compareUrls(expected: Facts, actual: Facts, emit: Emit) {
  const have = new Set(actual.urls.map((u) => urlKey(u.value)));
  const want = new Set(expected.urls.map((u) => urlKey(u.value)));
  for (const u of expected.urls) if (!have.has(urlKey(u.value))) emit("missing", u.path, u.value, null);
  if (actual.urlExtras) for (const u of actual.urls) if (!want.has(urlKey(u.value))) emit("extra", u.path, null, u.value);
}

// ---- Ordering and entry point ----

const segments = (path: string) => path.split("/").slice(1);
function comparePaths(a: string, b: string): number {
  const [x, y] = [segments(a), segments(b)];
  for (let i = 0; i < Math.min(x.length, y.length); i += 1) {
    const [p, q] = [x[i]!, y[i]!];
    const numeric = /^\d+$/.test(p) && /^\d+$/.test(q);
    const order = numeric ? Number(p) - Number(q) : p < q ? -1 : p > q ? 1 : 0;
    if (order !== 0) return order;
  }
  return x.length - y.length;
}

type Section = (expected: Facts, actual: Facts, emit: Emit) => void;
const SECTIONS: Section[] = [compareScalars, compareUrls, compareWork, compareEducation, compareSkills, compareProjects];

function factsOf(profile: CareerProfile, input: DriftInput): { expected: Facts; actual: Facts } {
  const expected = structuredFacts(privacyFilter(profile, input.surface));
  return { expected, actual: input.source === "resume" ? resumeFacts(input.doc, expected) : structuredFacts(input.data) };
}

/** Compares the profile with each input. Items come grouped by source in the order resume, site-data, site-url, then by section and path. */
export function detectDrift(profile: CareerProfile, inputs: DriftInput[]): DriftReport {
  const ordered = [...inputs].sort((a, b) => SOURCES.indexOf(a.source) - SOURCES.indexOf(b.source));
  const items: DriftItem[] = [];
  for (const input of ordered) {
    const { expected, actual } = factsOf(profile, input);
    for (const section of SECTIONS) {
      const found: DriftItem[] = [];
      section(expected, actual, (kind, path, profileValue, sourceValue) => found.push({ source: input.source, kind, path, profileValue, sourceValue }));
      items.push(...found.sort((a, b) => comparePaths(a.path, b.path) || KIND_RANK[a.kind] - KIND_RANK[b.kind]));
    }
  }
  const summary: Record<DriftKind, number> = { missing: 0, extra: 0, different: 0 };
  for (const item of items) summary[item.kind] += 1;
  return { ok: items.length === 0, sources: ordered.map((i) => i.source), summary, items };
}
