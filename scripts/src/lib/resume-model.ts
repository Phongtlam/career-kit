// Normalized resume model: profile (+ optional reorder/hide variant) to header lines and sections.
// Every writer (docx, html, txt, md) renders this one model, so their content cannot drift apart.
import { privacyFilter, type Surface } from "./privacy";
import { parsePointer } from "./pointer";
import type { CareerProfile, ProjectEntry, WorkEntry } from "./profile";

export interface Run {
  text: string;
  bold?: boolean;
  href?: string;
}
export type BlockKind = "text" | "role" | "bullet";
export interface Block {
  kind: BlockKind;
  runs: Run[];
  /** Right-aligned text on the same line (roles and education). */
  dates?: string;
}
export interface Section {
  heading: string;
  blocks: Block[];
}
export interface ResumeModel {
  name: string;
  title?: string;
  contact: string[];
  links: { text: string; href: string }[];
  sections: Section[];
}

/** Only ordering and hiding: a variant can never add or change text. */
export interface Variant {
  workOrder?: number[];
  highlightOrder?: Record<string, number[]>;
  skillsOrder?: number[];
  hide?: string[];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const EN_DASH = "–";
const SEPARATOR = " · ";
const VARIANT_KEYS = ["workOrder", "highlightOrder", "skillsOrder", "hide"];

export function formatDate(iso: string): string {
  const [year, month] = iso.split("-");
  const index = Number(month) - 1;
  return month && MONTHS[index] ? `${MONTHS[index]} ${year}` : (year ?? iso);
}

export function formatRange(start?: string, end?: string): string | undefined {
  if (!start) return end ? formatDate(end) : undefined;
  return `${formatDate(start)} ${EN_DASH} ${end ? formatDate(end) : "Present"}`;
}

export const stripScheme = (url: string) => url.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/\/$/, "");

// ---- Variant validation and application ----

function fail(message: string): never {
  throw new Error(`variant: ${message}`);
}

function checkOrder(order: unknown, length: number, where: string): number[] {
  if (!Array.isArray(order)) fail(`${where} must be an array of indexes`);
  const seen = new Set<number>();
  for (const i of order) {
    if (!Number.isInteger(i) || i < 0 || i >= length) fail(`${where} references index ${i}, which does not exist (0-${length - 1})`);
    if (seen.has(i)) fail(`${where} lists index ${i} twice`);
    seen.add(i);
  }
  return order as number[];
}

/** Listed indexes first, the rest keep their original order. */
function applyOrder<T>(items: T[], order?: number[]): { item: T; index: number }[] {
  const indexed = items.map((item, index) => ({ item, index }));
  if (!order) return indexed;
  const rest = indexed.filter(({ index }) => !order.includes(index));
  return [...order.map((i) => indexed[i]!), ...rest];
}

function checkHide(hide: unknown, profile: CareerProfile): Set<string> {
  if (!Array.isArray(hide)) fail("hide must be an array of JSON pointers");
  for (const pointer of hide) {
    const [root, i, sub, j] = parsePointer(String(pointer));
    const ok = hidablePointer(profile, root, i, sub, j);
    if (!ok) fail(`hide pointer "${pointer}" does not point at a hideable item of the profile`);
  }
  return new Set(hide as string[]);
}

function hidablePointer(profile: CareerProfile, root?: string, i?: string, sub?: string, j?: string): boolean {
  const has = (list: unknown[] | undefined, idx?: string) => list !== undefined && idx !== undefined && idx in list;
  if (root === "basics") return i === "summary" && sub === undefined;
  if (root === "work") {
    if (!has(profile.work, i)) return false;
    if (sub === undefined) return true;
    return sub === "highlights" && has(profile.work![Number(i)]!.highlights, j);
  }
  if (root === "skills") {
    if (!has(profile.skills, i)) return false;
    if (sub === undefined) return true;
    return sub === "keywords" && has(profile.skills![Number(i)]!.keywords, j);
  }
  if (root === "projects") {
    if (!has(profile.projects, i)) return false;
    if (sub === undefined) return true;
    return sub === "highlights" && has(profile.projects![Number(i)]!.highlights, j);
  }
  return root === "education" && sub === undefined && has(profile.education, i);
}

export function validateVariant(variant: unknown, profile: CareerProfile): Variant {
  if (variant === null || typeof variant !== "object" || Array.isArray(variant)) fail("must be a JSON object");
  const v = variant as Record<string, unknown>;
  for (const key of Object.keys(v)) {
    if (!VARIANT_KEYS.includes(key)) {
      fail(`"${key}" is not allowed: a variant may only reorder or hide existing content (${VARIANT_KEYS.join(", ")})`);
    }
  }
  if (v.workOrder !== undefined) checkOrder(v.workOrder, profile.work?.length ?? 0, "workOrder");
  if (v.skillsOrder !== undefined) checkOrder(v.skillsOrder, profile.skills?.length ?? 0, "skillsOrder");
  if (v.hide !== undefined) checkHide(v.hide, profile);
  if (v.highlightOrder !== undefined) {
    for (const [key, order] of Object.entries(v.highlightOrder as Record<string, unknown>)) {
      const job = profile.work?.[Number(key)];
      if (!job) fail(`highlightOrder references work index ${key}, which does not exist`);
      checkOrder(order, job.highlights?.length ?? 0, `highlightOrder.${key}`);
    }
  }
  return v as Variant;
}

// ---- Model building ----

const text = (value: string): Block => ({ kind: "text", runs: [{ text: value }] });

function workBlocks(job: WorkEntry, i: number, domain: string | undefined, variant: Variant, hidden: Set<string>): Block[] {
  const header = [job.name, job.position, domain].filter(Boolean).join(SEPARATOR);
  const highlights = applyOrder(job.highlights ?? [], variant.highlightOrder?.[String(i)])
    .filter(({ index }) => !hidden.has(`/work/${i}/highlights/${index}`))
    .map(({ item }): Block => ({ kind: "bullet", runs: [{ text: item }] }));
  return [{ kind: "role", runs: [{ text: header, bold: true }], dates: formatRange(job.startDate, job.endDate) }, ...highlights];
}

function experienceSection(profile: CareerProfile, variant: Variant, hidden: Set<string>): Section | undefined {
  const domains = profile["x-careerkit"]?.work ?? [];
  const blocks = applyOrder(profile.work ?? [], variant.workOrder)
    .filter(({ index }) => !hidden.has(`/work/${index}`))
    .flatMap(({ item, index }) => workBlocks(item, index, domains[index]?.domain, variant, hidden));
  return blocks.length ? { heading: "Experience", blocks } : undefined;
}

function projectBlocks(project: ProjectEntry, i: number, hidden: Set<string>): Block[] {
  const header = [project.name, project.url ? stripScheme(project.url) : undefined].filter(Boolean).join(SEPARATOR);
  const bullets = (project.highlights ?? [])
    .filter((_, j) => !hidden.has(`/projects/${i}/highlights/${j}`))
    .map((item): Block => ({ kind: "bullet", runs: [{ text: item }] }));
  return [
    { kind: "role", runs: [{ text: header, bold: true }], dates: formatRange(project.startDate, project.endDate) },
    ...(project.description ? [text(project.description)] : []),
    ...bullets,
  ];
}

function projectsSection(profile: CareerProfile, hidden: Set<string>): Section | undefined {
  const blocks = (profile.projects ?? []).flatMap((p, i) => (hidden.has(`/projects/${i}`) ? [] : projectBlocks(p, i, hidden)));
  return blocks.length ? { heading: "Projects", blocks } : undefined;
}

function skillsSection(profile: CareerProfile, variant: Variant, hidden: Set<string>): Section | undefined {
  const blocks: Block[] = [];
  for (const { item, index } of applyOrder(profile.skills ?? [], variant.skillsOrder)) {
    if (hidden.has(`/skills/${index}`)) continue;
    const keywords = (item.keywords ?? []).filter((_, k) => !hidden.has(`/skills/${index}/keywords/${k}`));
    if (keywords.length) {
      blocks.push({ kind: "text", runs: [{ text: `${item.name}: `, bold: true }, { text: keywords.join(", ") }] });
    }
  }
  return blocks.length ? { heading: "Skills", blocks } : undefined;
}

function educationSection(profile: CareerProfile, hidden: Set<string>): Section | undefined {
  const blocks = (profile.education ?? [])
    .map((e, i) => ({ e, i }))
    .filter(({ i }) => !hidden.has(`/education/${i}`))
    .map(({ e }): Block => {
      const degree = [e.studyType, e.area].filter(Boolean).join(" ");
      return {
        kind: "role",
        runs: [{ text: [e.institution, degree].filter(Boolean).join(SEPARATOR), bold: true }],
        dates: formatRange(e.startDate, e.endDate),
      };
    });
  return blocks.length ? { heading: "Education", blocks } : undefined;
}

function contactLine(profile: CareerProfile): string[] {
  const { location, phone, email } = profile.basics;
  const where = [location?.city, location?.region].filter(Boolean).join(", ");
  return [where, phone, email].filter((v): v is string => Boolean(v));
}

export interface ModelOptions {
  /** Optional sections to render; defaults to the profile's x-careerkit.resume.sections. */
  sections?: string[];
  /** Privacy surface to filter for. Defaults to "resume"; the HTML twin that becomes the PDF uses "pdf". */
  surface?: Extract<Surface, "resume" | "pdf">;
}

/** Builds the model for the `resume` surface (or `pdf` via options.surface). Reads only the (filtered) profile; adds no text of its own. */
export function buildResumeModel(source: CareerProfile, variantInput?: unknown, options: ModelOptions = {}): ResumeModel {
  const optional = new Set(options.sections ?? source["x-careerkit"]?.resume?.sections ?? []);
  const variant = variantInput === undefined ? {} : validateVariant(variantInput, source);
  const hidden = new Set(variant.hide ?? []);
  const profile = privacyFilter(source, options.surface ?? "resume");
  const { basics } = profile;
  const summary = basics.summary && !hidden.has("/basics/summary") ? { heading: "Summary", blocks: [text(basics.summary)] } : undefined;
  const urls = [basics.url, ...(basics.profiles ?? []).map((p) => p.url)].filter((u): u is string => Boolean(u));
  return {
    name: basics.name,
    title: basics.label,
    contact: contactLine(profile),
    links: urls.map((href) => ({ text: stripScheme(href), href })),
    sections: [summary, experienceSection(profile, variant, hidden), optional.has("projects") ? projectsSection(profile, hidden) : undefined, skillsSection(profile, variant, hidden), educationSection(profile, hidden)]
      .filter((s): s is Section => s !== undefined),
  };
}


export const blockText = (block: Block): string => block.runs.map((r) => r.text).join("");
