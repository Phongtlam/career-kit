// The tailoring guard: a proposed tailoring may reorder, hide and rephrase existing facts, never add new ones.
import { newClaims } from "./claims";
import { resolvePointer } from "./pointer";
import { validateProfile, type CareerProfile, type SourceRef } from "./profile";
import { validateVariant, type Variant } from "./resume-model";

export interface TailoringInput {
  variant?: Variant;
  rewrites?: { pointer: string; text: string }[];
  summary?: string;
}
export type Rule = "shape" | "variant" | "pointer" | "number" | "proper-noun" | "new-term" | "skill" | "invalid";
export interface Violation {
  pointer: string;
  rule: Rule;
  message: string;
  terms?: string[];
}
export interface Change {
  pointer: string;
  before: string;
  after: string;
}
export type TailoringResult =
  | { ok: true; profile: CareerProfile; variant: Variant; changes: Change[] }
  | { ok: false; violations: Violation[] };

const INPUT_KEYS = ["variant", "rewrites", "summary"];
const SUMMARY_POINTER = "/basics/summary";
const REWRITABLE = /^\/(?:work|projects)\/\d+\/highlights\/\d+$/;
const TAILORED_SUFFIX = "+tailored";

const isRewritable = (pointer: string) => pointer === SUMMARY_POINTER || REWRITABLE.test(pointer);

const strings = (node: unknown): string[] => {
  if (typeof node === "string") return [node];
  if (Array.isArray(node)) return node.flatMap(strings);
  return [];
};
const present = (...values: unknown[]) => values.flatMap(strings);

/**
 * The text a summary rewrite may draw on: fact fields only. Phone, email, urls, location, profiles and every date are
 * left out, so "managed 555 engineers" cannot hide behind a phone number or postal code.
 */
function profileFacts(profile: CareerProfile): string {
  const { basics } = profile;
  return [
    ...present(basics.label, basics.summary),
    ...(profile.work ?? []).flatMap((w) => present(w.name, w.position, w.summary, w.highlights)),
    ...(profile.projects ?? []).flatMap((p) => present(p.name, p.description, p.highlights)),
    ...(profile.skills ?? []).flatMap((g) => present(g.name, g.keywords)),
    ...(profile.education ?? []).flatMap((e) => present(e.institution, e.area, e.studyType)),
  ].join("\n");
}

function shapeViolations(input: unknown): Violation[] {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return [{ pointer: "", rule: "shape", message: "tailoring must be a JSON object with variant, rewrites and/or summary" }];
  }
  const bad = Object.keys(input).filter((k) => !INPUT_KEYS.includes(k));
  return bad.map((k) => ({ pointer: "", rule: "shape" as const, message: `"${k}" is not allowed in a tailoring file (allowed: ${INPUT_KEYS.join(", ")})` }));
}

function variantViolations(profile: CareerProfile, variant: unknown): { variant: Variant; violations: Violation[] } {
  if (variant === undefined) return { variant: {}, violations: [] };
  try {
    return { variant: validateVariant(variant, profile), violations: [] };
  } catch (err) {
    return { variant: {}, violations: [{ pointer: "/variant", rule: "variant", message: (err as Error).message }] };
  }
}

interface Rewrite {
  pointer: string;
  text: string;
}

function collectRewrites(input: TailoringInput): { rewrites: Rewrite[]; violations: Violation[] } {
  const rewrites = [...(input.rewrites ?? [])];
  if (input.summary !== undefined) rewrites.push({ pointer: SUMMARY_POINTER, text: input.summary });
  const seen = new Set<string>();
  const violations: Violation[] = [];
  for (const r of rewrites) {
    if (seen.has(r.pointer)) violations.push({ pointer: r.pointer, rule: "pointer", message: `${r.pointer} is rewritten more than once` });
    seen.add(r.pointer);
  }
  return { rewrites, violations };
}

function pointerViolation(profile: CareerProfile, r: Rewrite): Violation | undefined {
  if (!isRewritable(r.pointer)) {
    return { pointer: r.pointer, rule: "pointer", message: `${r.pointer} cannot be rewritten: only work or project highlights and ${SUMMARY_POINTER} may be rephrased` };
  }
  const current = resolvePointer(profile, r.pointer);
  if (typeof current !== "string") return { pointer: r.pointer, rule: "pointer", message: `${r.pointer} does not exist in the profile, so there is nothing to rephrase` };
  if (typeof r.text !== "string" || r.text.trim() === "") return { pointer: r.pointer, rule: "pointer", message: `${r.pointer} needs non-empty replacement text` };
  return undefined;
}

function claimViolations(profile: CareerProfile, r: Rewrite): Violation[] {
  const whole = profileFacts(profile);
  const original = resolvePointer(profile, r.pointer) as string;
  const facts = r.pointer === SUMMARY_POINTER ? whole : original;
  const found = newClaims(r.text, { facts, skills: whole });
  const scope = r.pointer === SUMMARY_POINTER ? "anywhere in the profile" : "in the original fact";
  const make = (rule: Rule, terms: string[], what: string): Violation[] =>
    terms.length ? [{ pointer: r.pointer, rule, terms, message: `${what} not found ${rule === "skill" ? "anywhere in the profile" : scope}: ${terms.join(", ")}` }] : [];
  return [
    ...make("number", found.numbers, "New number or amount"),
    ...make("proper-noun", found.properNouns, "New name (employer, product, person or place)"),
    ...make("new-term", found.newTerms, "New word that is neither in the original text nor common English"),
    ...make("skill", found.skills, "New skill or tool"),
  ];
}

function withTailoredSource(profile: CareerProfile, pointer: string): void {
  const sources = (profile["x-careerkit"] ??= { version: "1" }).sources ??= {};
  const covering = Object.keys(sources)
    .filter((key) => pointer === key || pointer.startsWith(`${key}/`))
    .sort((a, b) => b.length - a.length)[0];
  const base: SourceRef | undefined = covering ? sources[covering] : undefined;
  if (!base) return;
  sources[pointer] = { source: base.source, ref: base.ref.endsWith(TAILORED_SUFFIX) ? base.ref : `${base.ref}${TAILORED_SUFFIX}` };
}

function setPointer(root: CareerProfile, pointer: string, value: string): void {
  const segments = pointer.slice(1).split("/");
  const last = segments.pop()!;
  const parent = segments.reduce<Record<string, unknown>>((node, seg) => node[seg] as Record<string, unknown>, root as unknown as Record<string, unknown>);
  parent[last] = value;
}

export function applyTailoring(profile: CareerProfile, input: TailoringInput): TailoringResult {
  const shape = shapeViolations(input);
  if (shape.length) return { ok: false, violations: shape };
  const { variant, violations } = variantViolations(profile, input.variant);
  const collected = collectRewrites(input);
  violations.push(...collected.violations);
  const valid = collected.rewrites.filter((r) => {
    const problem = pointerViolation(profile, r);
    if (problem) violations.push(problem);
    return !problem;
  });
  violations.push(...valid.flatMap((r) => claimViolations(profile, r)));
  if (violations.length) return { ok: false, violations };

  const tailored = structuredClone(profile);
  const changes: Change[] = valid.map((r) => ({ pointer: r.pointer, before: resolvePointer(profile, r.pointer) as string, after: r.text }));
  for (const c of changes) {
    setPointer(tailored, c.pointer, c.after);
    withTailoredSource(tailored, c.pointer);
  }
  const check = validateProfile(tailored);
  if (!check.ok) {
    return { ok: false, violations: check.errors.map((e) => ({ pointer: e.pointer, rule: "invalid" as const, message: e.message })) };
  }
  return { ok: true, profile: tailored, variant, changes };
}
