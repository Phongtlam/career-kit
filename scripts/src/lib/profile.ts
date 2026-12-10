// Career profile: types, loading, and validation (JSON schema + source coverage).
// Shared module, not a CLI entry: it is bundled into each script that imports it.
import { readFileSync } from "node:fs";
import type { ErrorObject } from "ajv";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import schema from "../../../schema/career-profile.schema.json";
import type { ModuleSettings } from "../../../templates/site-core/modules/options";
import { isCovered, resolvePointer, toPointer } from "./pointer";

// ---- Types (hand-written to match schema/career-profile.schema.json) ----

/** Every theme shipped in templates/site-themes (a test keeps this list, the schema enum and the folders in step). */
export type ThemeName = "professional" | "playful" | "product" | "fallback";

export type SourceKind = "resume" | "repo" | "site" | "interview";
export interface SourceRef {
  source: SourceKind;
  ref: string;
}

export interface PrivacyFlags {
  resume?: boolean;
  site?: boolean;
  resumeJson?: boolean;
  pdf?: boolean;
}
export type PrivacyField = "phone" | "email" | "address" | "location";
export type PrivacyConfig = Partial<Record<PrivacyField, PrivacyFlags>>;

// A module is either switched on/off or configured with an object (the module names and option types live in site-core's modules/options.ts).
export type SiteModules = ModuleSettings;
export interface SiteConfig {
  url?: string;
  audience?: string;
  /** A theme folder name in templates/site-themes (scaffold-site checks it against the folders). */
  theme?: ThemeName;
  sections?: string[];
  modules?: SiteModules;
  aiCrawlers?: "allow" | "block-training";
  twitter?: string;
  /** YYYY-MM-DD: overrides the latest-date heuristic for sitemap lastmod. */
  updated?: string;
}
export interface WritingEntry {
  title: string;
  url: string;
  date?: string;
  description?: string;
}
export interface ResumeConfig {
  sections?: "projects"[];
  preset?: string;
}
export interface CareerKitExtension {
  version: "1";
  sources?: Record<string, SourceRef>;
  work?: { domain?: string; highlightsPair?: [string, string] }[];
  privacy?: PrivacyConfig;
  targetRoles?: string[];
  resume?: ResumeConfig;
  site?: SiteConfig;
  writing?: WritingEntry[];
}

export interface Location {
  address?: string;
  postalCode?: string;
  city?: string;
  countryCode?: string;
  region?: string;
}
export interface Basics {
  name: string;
  label?: string;
  image?: string;
  email?: string;
  phone?: string;
  url?: string;
  summary?: string;
  location?: Location;
  profiles?: { network: string; username?: string; url: string }[];
}
export interface WorkEntry {
  name: string;
  position: string;
  url?: string;
  startDate: string;
  endDate?: string;
  summary?: string;
  highlights?: string[];
}
export interface EducationEntry {
  institution: string;
  url?: string;
  area?: string;
  studyType?: string;
  startDate?: string;
  endDate?: string;
  score?: string;
  courses?: string[];
}
export interface SkillGroup {
  name: string;
  level?: string;
  keywords?: string[];
}
export interface ProjectEntry {
  name: string;
  description?: string;
  url?: string;
  startDate?: string;
  endDate?: string;
  highlights?: string[];
}
export interface CareerProfile {
  basics: Basics;
  work?: WorkEntry[];
  education?: EducationEntry[];
  skills?: SkillGroup[];
  projects?: ProjectEntry[];
  certificates?: Record<string, unknown>[];
  publications?: Record<string, unknown>[];
  awards?: Record<string, unknown>[];
  languages?: Record<string, unknown>[];
  interests?: Record<string, unknown>[];
  references?: Record<string, unknown>[];
  "x-careerkit"?: CareerKitExtension;
}

export interface ValidationIssue {
  /** JSON pointer to the offending value ("" is the document root). */
  pointer: string;
  message: string;
}
export interface ValidationResult {
  ok: boolean;
  errors: ValidationIssue[];
}

// ---- Facts that need a source ----

const WORK_FIELDS = ["name", "position", "startDate", "endDate", "summary"] as const;

function stringLeaves(node: unknown, segments: string[]): string[] {
  if (typeof node === "string") return [toPointer(segments)];
  if (node === null || typeof node !== "object") return [];
  return Object.entries(node).flatMap(([key, child]) => stringLeaves(child, [...segments, key]));
}

function workPointers(work: WorkEntry[]): string[] {
  return work.flatMap((entry, i) => [
    ...WORK_FIELDS.filter((f) => typeof entry[f] === "string").map((f) => toPointer(["work", String(i), f])),
    ...stringLeaves(entry.highlights, ["work", String(i), "highlights"]),
  ]);
}

function skillPointers(skills: SkillGroup[]): string[] {
  return skills.flatMap((group, i) => stringLeaves(group.keywords, ["skills", String(i), "keywords"]));
}

/** Every leaf string that must be traceable to a source. */
export function factPointers(profile: CareerProfile): string[] {
  return [
    ...(profile.basics?.summary === undefined ? [] : ["/basics/summary"]),
    ...workPointers(profile.work ?? []),
    ...stringLeaves(profile.education, ["education"]),
    ...skillPointers(profile.skills ?? []),
    ...stringLeaves(profile.projects, ["projects"]),
  ];
}

// ---- Validation ----

const ajv = new Ajv2020({ allErrors: true, strict: false, verbose: true });
addFormats(ajv);
const validateSchema = ajv.compile(schema);

// A pattern error is unreadable on its own; the schema's description says what is expected.
function readableMessage(e: ErrorObject): string {
  const hint = e.keyword === "pattern" ? (e.parentSchema as { description?: string })?.description : undefined;
  return hint ? `must be ${hint}` : (e.message ?? "is invalid");
}

function schemaIssues(profile: unknown): ValidationIssue[] {
  if (validateSchema(profile)) return [];
  return (validateSchema.errors ?? []).map((e) => ({
    pointer: e.instancePath,
    message: readableMessage(e),
  }));
}

function sourceIssues(profile: CareerProfile): ValidationIssue[] {
  const sources = profile["x-careerkit"]?.sources ?? {};
  const dangling = Object.keys(sources)
    .filter((key) => resolvePointer(profile, key) === undefined)
    .map((pointer) => ({ pointer, message: "source points at a fact that does not exist" }));
  const missing = factPointers(profile)
    .filter((pointer) => !isCovered(pointer, sources))
    .map((pointer) => ({ pointer, message: "fact has no source in x-careerkit.sources" }));
  return [...dangling, ...missing];
}

/** Schema check first; the source-coverage rule runs only on schema-valid profiles. */
export function validateProfile(profile: unknown): ValidationResult {
  const errors = schemaIssues(profile);
  if (errors.length === 0) errors.push(...sourceIssues(profile as CareerProfile));
  return { ok: errors.length === 0, errors };
}

export function loadProfile(path: string): CareerProfile {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as CareerProfile;
  } catch (err) {
    throw new Error(`cannot read profile ${path}: ${(err as Error).message}`);
  }
}
