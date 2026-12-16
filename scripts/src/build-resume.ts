// Usage: build-resume <profile.json> [--preset classic] [--format letter|a4] [--variant variant-<slug>.json] [--sections projects] [--out dir] [--slug name] [--date YYYY-MM-DD]
// Writes resume-<date>[-slug].{docx,html,txt,md} to --out (docx/txt/md use the "resume" privacy surface, html, which becomes the PDF, uses "pdf") (default ./career/out) and prints the paths as JSON.
// --format sets the page size of both the docx and the html @page (default: the preset's page); pass the same value to print-pdf.
// Exit codes: 0 ok, 2 usage, 3 invalid profile or runtime/I/O error.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { DATE_PATTERN, EXIT, SLUG_PATTERN, UsageError, isMain, parseArgs, runMain, today } from "./lib/cli";
import { loadProfile } from "./lib/profile-load";
import { validateProfile } from "./lib/profile";
import { getPreset, isPageFormat, PAGE_FORMATS, PRESET_NAMES, type PageFormat } from "./lib/preset";
import { renderDocx } from "./lib/resume-docx";
import { renderHtml } from "./lib/resume-html";
import { buildResumeModel } from "./lib/resume-model";
import { renderMd, renderTxt } from "./lib/resume-text";

const DEFAULT_OUT = join("career", "out");
const USAGE = `usage: build-resume <profile.json> [--preset ${PRESET_NAMES.join("|")}] [--format ${PAGE_FORMATS.join("|")}] [--variant file] [--sections projects] [--out dir] [--slug name] [--date YYYY-MM-DD]`;

export interface BuildOptions {
  profilePath: string;
  preset?: string;
  /** Page size for the docx and the html; defaults to the preset's page. */
  format?: PageFormat;
  variantPath?: string;
  /** Optional sections, comma separated (only "projects"). Defaults to the profile's x-careerkit.resume.sections. */
  sections?: string;
  outDir?: string;
  slug?: string;
  date?: string;
}
export interface BuildResult {
  docx: string;
  html: string;
  txt: string;
  md: string;
}

export async function buildResume(opts: BuildOptions): Promise<BuildResult> {
  const date = opts.date ?? today();
  if (!DATE_PATTERN.test(date)) throw new Error(`--date must be YYYY-MM-DD, got "${date}"`);
  if (opts.slug !== undefined && !SLUG_PATTERN.test(opts.slug)) throw new Error(`--slug may contain only letters, digits and hyphens, got "${opts.slug}"`);
  const profile = loadProfile(opts.profilePath);
  const { ok, errors } = validateProfile(profile);
  if (!ok) throw new Error(`profile is invalid:\n${errors.map((e) => `  ${e.pointer || "(root)"}: ${e.message}`).join("\n")}`);
  const named = getPreset(opts.preset ?? profile["x-careerkit"]?.resume?.preset ?? "classic");
  const preset = opts.format ? { ...named, page: opts.format } : named;
  const variant = opts.variantPath ? (JSON.parse(readFileSync(opts.variantPath, "utf8")) as unknown) : undefined;
  const sections = opts.sections?.split(",").map((s) => s.trim()).filter(Boolean);
  const model = buildResumeModel(profile, variant, { sections });
  // The HTML twin exists only to be printed to PDF, so it follows the (stricter) pdf privacy surface.
  const pdfModel = buildResumeModel(profile, variant, { sections, surface: "pdf" });

  const outDir = resolve(opts.outDir ?? DEFAULT_OUT);
  mkdirSync(outDir, { recursive: true });
  const base = join(outDir, `resume-${date}${opts.slug ? `-${opts.slug}` : ""}`);
  const result: BuildResult = { docx: `${base}.docx`, html: `${base}.html`, txt: `${base}.txt`, md: `${base}.md` };
  writeFileSync(result.docx, await renderDocx(model, preset));
  writeFileSync(result.html, renderHtml(pdfModel, preset));
  writeFileSync(result.txt, renderTxt(model));
  writeFileSync(result.md, renderMd(model));
  return result;
}

export async function main(argv: string[]): Promise<number> {
  const { strings, positionals } = parseArgs(argv, {
    string: ["preset", "format", "variant", "sections", "out", "slug", "date"],
    positionals: { min: 1, max: 1 },
    usage: USAGE,
  });
  const format = strings["format"];
  if (format !== undefined && !isPageFormat(format)) throw new UsageError(USAGE);
  const result = await buildResume({
    profilePath: positionals[0]!,
    preset: strings["preset"],
    format,
    variantPath: strings["variant"],
    sections: strings["sections"],
    outDir: strings["out"],
    slug: strings["slug"],
    date: strings["date"],
  });
  console.log(JSON.stringify(result, null, 2));
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain(main);
