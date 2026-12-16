// Usage: scaffold-site --profile <profile.json> --theme <name> [--modules timeline,map,...] --out <dir>
//                      [--url https://example.com] [--force] [--with-samples] [--with-tests]
//        scaffold-site --update --profile <profile.json> --out <site-dir> [--theme <name>] [--modules ...] [--url ...] [--force] [--dry-run]
// Turns templates/site-core plus one theme from templates/site-themes into a standalone Next.js project:
// copies the files, points the @theme alias at the theme folder, rewrites package.json and tsconfig.json so the
// project no longer depends on this repository, and writes site.config.ts and data/*.json from the profile.
// It also writes .career-kit.json (plugin version, theme, modules, generated files) so the site can be updated later.
// --update rewrites only the generated files of an existing site (site.config.ts, data/*.json, the @theme alias, .career-kit.json) and
// copies a new theme folder when the theme changed; content/, public/, app/, lib/, modules/, components/ and theme edits are never touched.
// --update --dry-run prints the same JSON plus `diffs` (a unified diff per changed file) and writes nothing.
// The e2e specs, playwright.config.ts and lighthouserc.json (and the Playwright dev dependencies) are copied only with --with-samples or --with-tests.
// The templates are read from the plugin folder at run time (the script's own folder, two levels up); they are not
// bundled into dist. Nothing is installed and no git repository is created.
// Exit codes: 0 ok, 2 usage (bad flags, unknown theme or module, non-empty --out without --force, --update without .career-kit.json), 3 invalid profile or I/O error.
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { EXIT, UsageError, isMain, parseArgs, runMain } from "./lib/cli";
import { MODULE_NAMES, type ModuleName } from "./lib/modules";
import { loadProfile } from "./lib/profile-load";
import { validateProfile, type CareerProfile, type SiteModules } from "./lib/profile";
import { GITIGNORE, WRITING_README, siteReadme } from "./lib/site-docs";
import { buildSiteFiles, type SiteFiles } from "./lib/site-files";
import { unifiedDiff } from "./lib/unified-diff";
import { themeManifestProblems, type ThemeManifest } from "./lib/theme-manifest";

export { themeManifestProblems };

const USAGE =
  "usage: scaffold-site --profile <profile.json> --theme <name> [--modules timeline,map,feedImport,scheduling] --out <dir> [--url https://...] [--force] [--with-samples] [--with-tests]\n" +
  "       scaffold-site --update --profile <profile.json> --out <site-dir> [--theme <name>] [--modules ...] [--url https://...] [--force] [--dry-run]";

/** Names skipped wherever they occur in the core template. */
const SKIPPED_NAMES = new Set(["node_modules", ".next", "test-results", "playwright-report", ".lighthouseci", "tsconfig.tsbuildinfo", "next-env.d.ts"]);
/** The only entries at the core template root that are always copied (everything else, such as tests, .env files or notes, stays behind). */
const COPIED_ROOT = new Set(["app", "components", "lib", "modules", "theme", "public", "next.config.ts"]);
/** Copied only with --with-samples or --with-tests: browser tests and Lighthouse. */
const TEST_ROOT = new Set(["e2e", "playwright.config.ts", "lighthouserc.json"]);
/** Paths (relative to --out) that belong to the user once written: --force never overwrites them, it writes `<name>.new` instead. */
const USER_OWNED = [/^content\//, /^public\//, /^README\.md$/, /^\.gitignore$/];
const SKIPPED_THEME_FILES = new Set(["preview.png", "package.json"]);
const DROPPED_SCRIPTS = ["test", "test:leak"];
const TEST_SCRIPTS = ["test:e2e", "lhci"];
const DROPPED_DEV_DEPENDENCIES = ["vitest", "@lhci/cli"];
const TEST_DEV_DEPENDENCIES = ["@playwright/test", "@axe-core/playwright"];
/** Lighthouse CI is run through npx at a pinned version instead of being a dependency (its install tree carries known vulnerabilities). */
const LHCI_SCRIPT = "npx -y @lhci/cli@0.15.1 autorun --config=lighthouserc.json";
const SITE_PACKAGE_VERSION = "0.1.0";
const DEFAULT_SLUG = "my";
const WORKSPACE_PREFIX = "workspace:";
const SITE_MANIFEST_FILE = ".career-kit.json";
const CONFIG_FILE = "site.config.ts";
const PROFILE_DATA_FILE = "data/profile.public.json";
const RESUME_DATA_FILE = "data/resume.public.json";
const FEED_CACHE_FILE = "data/feed-cache.json";
const TSCONFIG_FILE = "tsconfig.json";
const UNKNOWN_VERSION = "unknown";

export interface PluginPaths {
  root: string;
  core: string;
  themes: string;
}

/** What `.career-kit.json` records about a scaffolded site. No timestamp: the file is deterministic. */
export interface SiteManifest {
  pluginVersion: string;
  theme: string;
  modules: ModuleName[];
  /** Files this tool writes and rewrites on --update; do not edit them by hand. */
  generated: string[];
}

/** The plugin root: scripts/dist/<x>.mjs and scripts/src/<x>.ts both sit two levels below it. */
export function pluginPaths(metaUrl: string = import.meta.url): PluginPaths {
  const root = resolve(dirname(fileURLToPath(metaUrl)), "..", "..");
  return { root, core: join(root, "templates", "site-core"), themes: join(root, "templates", "site-themes") };
}

export const slugify = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || DEFAULT_SLUG;

const readJson = <T = any>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const jsonText = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Theme folders in templates/site-themes (every folder with a theme.json, the fallback theme included). */
export function availableThemes(paths: PluginPaths): string[] {
  return existsSync(paths.themes) ? readdirSync(paths.themes).filter((name) => existsSync(join(paths.themes, name, "theme.json"))).sort() : [];
}

const themeSource = (paths: PluginPaths, theme: string): string => join(paths.themes, theme);

/** The theme's manifest; a UsageError for an unknown theme, a plain Error for a malformed manifest. */
export function loadThemeManifest(paths: PluginPaths, theme: string): ThemeManifest {
  if (!availableThemes(paths).includes(theme)) {
    throw new UsageError(`unknown theme "${theme}"; available: ${availableThemes(paths).join(", ")}\n${USAGE}`);
  }
  const manifest = readJson<unknown>(join(themeSource(paths, theme), "theme.json"));
  const problems = themeManifestProblems(manifest, themeSource(paths, theme), theme);
  if (problems.length) throw new Error(`theme "${theme}" has an invalid theme.json:\n${problems.map((p) => `  ${p}`).join("\n")}`);
  return manifest as ThemeManifest;
}

function pluginVersion(paths: PluginPaths): string {
  const file = join(paths.root, ".claude-plugin", "plugin.json");
  return existsSync(file) ? (readJson<{ version?: string }>(file).version ?? UNKNOWN_VERSION) : UNKNOWN_VERSION;
}

/** Writes files under `out`; user-owned files that already exist are kept and the new version goes to `<name>.new`. */
class SiteWriter {
  /** With `dryRun` nothing touches the disk; `pending` holds what would have been written, by path relative to `out`. */
  readonly pending = new Map<string, Buffer>();
  readonly overwritten: string[] = [];
  readonly keptAsNew: string[] = [];
  /** Every file created or changed, relative to `out`. */
  readonly written: string[] = [];
  constructor(private readonly out: string, private readonly dryRun = false) {}

  private store(target: string, contents: string | Buffer): void {
    if (this.dryRun) this.pending.set(relative(this.out, target), Buffer.from(contents));
    else {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, contents);
    }
  }

  private target(rel: string): string {
    const kept = USER_OWNED.some((re) => re.test(rel));
    const full = join(this.out, rel);
    if (!existsSync(full)) return full;
    if (kept) {
      this.keptAsNew.push(`${rel}.new`);
      return `${full}.new`;
    }
    this.overwritten.push(rel);
    return full;
  }

  write(rel: string, contents: string | Buffer): void {
    const full = join(this.out, rel);
    if (existsSync(full) && Buffer.compare(readFileSync(full), Buffer.from(contents)) === 0) return;
    const target = this.target(rel);
    this.store(target, contents);
    this.written.push(relative(this.out, target));
  }

  /** Writes `<rel>.new` next to an existing, different file (never touches the file itself). */
  writeAsNew(rel: string, contents: Buffer): void {
    const target = `${join(this.out, rel)}.new`;
    this.store(target, contents);
    this.keptAsNew.push(`${rel}.new`);
    this.written.push(`${rel}.new`);
  }

  copy(from: string, rel: string): void {
    this.write(rel, readFileSync(from));
  }
}

/** Files under `source` as [path relative to source, absolute path], skipping entries for which `skip(path relative to source)` is true. Symlinks are refused. */
function listTree(source: string, skip: (relativePath: string) => boolean, base = source): [string, string][] {
  return readdirSync(source).flatMap((name): [string, string][] => {
    const from = join(source, name);
    const rel = relative(base, from);
    if (skip(rel)) return [];
    const info = lstatSync(from);
    if (info.isSymbolicLink()) throw new Error(`refusing to copy symlink in template: ${from}`);
    return info.isDirectory() ? listTree(from, skip, base) : [[rel, from]];
  });
}

function copyTree(source: string, writer: SiteWriter, targetRel: string, skip: (relativePath: string) => boolean): void {
  for (const [rel, from] of listTree(source, skip)) writer.copy(from, join(targetRel, rel));
}

function assertWritable(out: string, force: boolean): void {
  if (!existsSync(out)) return;
  if (!statSync(out).isDirectory()) throw new UsageError(`--out "${out}" exists and is not a directory`);
  if (readdirSync(out).length > 0 && !force) throw new UsageError(`--out "${out}" is not empty; pass --force to write into it anyway`);
}

function parseModules(raw: string | undefined): ModuleName[] | undefined {
  if (raw === undefined) return undefined;
  const names = raw.split(",").map((m) => m.trim()).filter(Boolean);
  const unknown = names.filter((n) => !MODULE_NAMES.includes(n as ModuleName));
  if (unknown.length) throw new UsageError(`unknown module(s): ${unknown.join(", ")}; known: ${MODULE_NAMES.join(", ")}`);
  return names as ModuleName[];
}

/** Modules to switch on: the --modules list (each must be supported), else the profile's own flags limited to what the theme supports. */
function chooseModules(theme: string, requested: ModuleName[] | undefined, fromProfile: SiteModules | undefined, manifest: ThemeManifest): ModuleName[] {
  const supported = manifest.supportedModules;
  if (requested) {
    const unsupported = requested.filter((m) => !supported.includes(m));
    if (unsupported.length) throw new UsageError(`theme "${theme}" does not support: ${unsupported.join(", ")} (supported: ${supported.join(", ") || "none"})`);
    return requested;
  }
  const wanted = MODULE_NAMES.filter((m) => Boolean(fromProfile?.[m]));
  const dropped = wanted.filter((m) => !supported.includes(m));
  if (dropped.length) console.error(`note: theme "${theme}" does not support ${dropped.join(", ")}; left off`);
  return wanted.filter((m) => supported.includes(m));
}

/** The profile with the chosen theme and exactly the chosen modules in its site settings. */
function withThemeAndModules(profile: CareerProfile, theme: string, modules: ModuleName[]): CareerProfile {
  const extension = profile["x-careerkit"];
  // A module keeps its options object (map places, feed url, ...) when it stays on; `true` otherwise; `false` when off.
  const flags = Object.fromEntries(MODULE_NAMES.map((m) => [m, modules.includes(m) ? (extension?.site?.modules?.[m] || true) : false]));
  const site = { ...extension?.site, theme, modules: flags };
  return { ...profile, "x-careerkit": { ...extension, site } } as unknown as CareerProfile;
}

type Deps = Record<string, string>;
/** Drops the named packages. A `workspace:` range has no meaning outside the monorepo, and no template package uses one: refuse it. */
function resolveDeps(deps: Deps | undefined, drop: string[]): Deps | undefined {
  if (!deps) return deps;
  const kept = Object.entries(deps).filter(([name]) => !drop.includes(name));
  const workspace = kept.find(([, spec]) => spec.startsWith(WORKSPACE_PREFIX));
  if (workspace) throw new Error(`cannot use ${workspace[0]}@${workspace[1]} outside the monorepo: templates must use registry versions`);
  return Object.fromEntries(kept);
}

function sitePackageJson(core: Record<string, any>, profile: CareerProfile, withTests: boolean) {
  const droppedScripts = withTests ? DROPPED_SCRIPTS : [...DROPPED_SCRIPTS, ...TEST_SCRIPTS];
  const kept = Object.entries(core["scripts"] as Record<string, string>).filter(([name]) => !droppedScripts.includes(name));
  const scripts = Object.fromEntries(kept.map(([name, command]) => [name, name === "lhci" ? LHCI_SCRIPT : command]));
  return {
    name: `${slugify(profile.basics.name)}-site`,
    version: SITE_PACKAGE_VERSION,
    private: true,
    description: `Personal site of ${profile.basics.name}, generated by career-kit`,
    scripts,
    dependencies: resolveDeps(core["dependencies"], []),
    devDependencies: resolveDeps(core["devDependencies"], withTests ? DROPPED_DEV_DEPENDENCIES : [...DROPPED_DEV_DEPENDENCIES, ...TEST_DEV_DEPENDENCIES]),
  };
}

/** The `@theme` entries of tsconfig paths for a theme folder. */
const themeAlias = (theme: string) => ({ "@theme": [`./theme-${theme}`], "@theme/*": [`./theme-${theme}/*`] });

/** The core tsconfig without its monorepo `extends` (the base options are inlined) and with @theme pointing at the theme folder. */
function siteTsconfig(core: Record<string, any>, base: Record<string, any>, theme: string) {
  const { extends: _extends, ...rest } = core;
  return {
    ...rest,
    compilerOptions: {
      ...base["compilerOptions"],
      ...core["compilerOptions"],
      paths: { ...core["compilerOptions"].paths, ...themeAlias(theme) },
    },
  };
}

function copyCore(paths: PluginPaths, writer: SiteWriter, withTests: boolean): void {
  copyTree(paths.core, writer, "", (rel) => {
    if (SKIPPED_NAMES.has(rel.split("/").at(-1)!)) return true;
    if (rel.includes("/")) return false;
    return !(COPIED_ROOT.has(rel) || (withTests && TEST_ROOT.has(rel)));
  });
}

function writeWriting(paths: PluginPaths, writer: SiteWriter, withSamples: boolean): void {
  const samples = join(paths.core, "content", "writing");
  if (withSamples && existsSync(samples)) copyTree(samples, writer, join("content", "writing"), () => false);
  writer.write(join("content", "writing", "README.md"), WRITING_README);
}

const themeSkip = (rel: string): boolean => SKIPPED_THEME_FILES.has(rel) || SKIPPED_NAMES.has(rel.split("/").at(-1)!);

function copyTheme(paths: PluginPaths, writer: SiteWriter, theme: string): void {
  copyTree(themeSource(paths, theme), writer, `theme-${theme}`, themeSkip);
}

/** An empty feed cache for sites with the feedImport module, so the build has a file to read; an existing cache is never overwritten. */
function writeFeedCache(writer: SiteWriter, out: string, config: SiteFiles["config"]): void {
  if (!config.modules.feedImport || existsSync(join(out, FEED_CACHE_FILE))) return;
  const cache = { url: config.moduleOptions?.feedImport?.url ?? null, fetchedAt: null, items: [] };
  writer.write(FEED_CACHE_FILE, jsonText(cache));
}

function generatedFiles(site: SiteFiles): string[] {
  const feed = site.config.modules.feedImport ? [FEED_CACHE_FILE] : [];
  return [...Object.keys(site.files), ...feed, TSCONFIG_FILE].sort();
}

function writeSiteManifest(writer: SiteWriter, paths: PluginPaths, theme: string, modules: ModuleName[], site: SiteFiles): void {
  const manifest: SiteManifest = { pluginVersion: pluginVersion(paths), theme, modules, generated: generatedFiles(site) };
  writer.write(SITE_MANIFEST_FILE, jsonText(manifest));
}

export interface ScaffoldOptions {
  profilePath: string;
  theme: string;
  out: string;
  modules?: ModuleName[];
  url?: string;
  force?: boolean;
  withSamples?: boolean;
  /** Copy e2e/, playwright.config.ts, lighthouserc.json and the Playwright dev dependencies (implied by withSamples). */
  withTests?: boolean;
  paths?: PluginPaths;
}

export interface ScaffoldResult {
  out: string;
  theme: string;
  modules: ModuleName[];
  /** Template files that already existed and were replaced (only possible with --force). */
  overwritten: string[];
  /** Your edited files (content, public, README, .gitignore) that were kept; the new version is next to them as `<name>.new`. */
  keptAsNew: string[];
}

function loadValidProfile(path: string): CareerProfile {
  const profile = loadProfile(path);
  const { ok, errors } = validateProfile(profile);
  if (!ok) throw new Error(`profile is invalid:\n${errors.map((e) => `  ${e.pointer || "(root)"}: ${e.message}`).join("\n")}`);
  return profile;
}

export function scaffoldSite(options: ScaffoldOptions): ScaffoldResult {
  const paths = options.paths ?? pluginPaths();
  const out = resolve(options.out);
  const manifest = loadThemeManifest(paths, options.theme);
  assertWritable(out, Boolean(options.force));
  const profile = loadValidProfile(options.profilePath);
  const modules = chooseModules(options.theme, options.modules, profile["x-careerkit"]?.site?.modules, manifest);
  // Build the generated files first so a bad --url fails before anything is written.
  const site = buildSiteFiles(withThemeAndModules(profile, options.theme, modules), { url: options.url });
  const withTests = Boolean(options.withTests || options.withSamples);
  const writer = new SiteWriter(out);

  copyCore(paths, writer, withTests);
  copyTheme(paths, writer, options.theme);
  writeWriting(paths, writer, Boolean(options.withSamples));
  writer.write(join("public", ".gitkeep"), "");
  for (const [file, contents] of Object.entries(site.files)) writer.write(file, contents);
  writeFeedCache(writer, out, site.config);
  writer.write("package.json", jsonText(sitePackageJson(readJson(join(paths.core, "package.json")), profile, withTests)));
  writer.write(TSCONFIG_FILE, jsonText(siteTsconfig(readJson(join(paths.core, TSCONFIG_FILE)), readJson(join(paths.root, "tsconfig.base.json")), options.theme)));
  writer.write(".gitignore", GITIGNORE);
  writer.write("README.md", siteReadme({ name: profile.basics.name, theme: options.theme, withTests }));
  writeSiteManifest(writer, paths, options.theme, modules, site);
  return { out, theme: options.theme, modules, overwritten: writer.overwritten, keptAsNew: writer.keptAsNew };
}

// ---- --update ----

export interface UpdateOptions {
  profilePath: string;
  out: string;
  /** Default: the profile's x-careerkit.site.theme, else the theme recorded in .career-kit.json. */
  theme?: string;
  modules?: ModuleName[];
  url?: string;
  /** With a theme switch onto an existing, different theme folder: write the shipped files next to yours as `.new`. */
  force?: boolean;
  /** Compute the result and the diffs, write nothing. */
  dryRun?: boolean;
  paths?: PluginPaths;
}

export interface UpdateResult {
  out: string;
  theme: string;
  previousTheme: string;
  modules: ModuleName[];
  /** Files created or rewritten with different contents (relative to --out). */
  changed: string[];
  /** Shipped theme files written as `<name>.new` next to your differing copies (only with --force). */
  keptAsNew: string[];
  notes: string[];
  /** Dry run only: a unified diff for each changed file (a new file shows as all added; binary files are named only). */
  diffs?: Record<string, string>;
}

function readSiteManifest(out: string): SiteManifest {
  const file = join(out, SITE_MANIFEST_FILE);
  if (!existsSync(file)) throw new UsageError(`--update needs an existing site: "${out}" has no ${SITE_MANIFEST_FILE}. Scaffold it first (without --update), or pass the folder that holds the site.`);
  try {
    return readJson<SiteManifest>(file);
  } catch {
    throw new UsageError(`${SITE_MANIFEST_FILE} in "${out}" is not valid JSON`);
  }
}

/** Template theme files that differ from (or are missing in) the site's theme folder. */
function themeDifferences(paths: PluginPaths, out: string, theme: string): { missing: [string, string][]; differing: [string, string][] } {
  const missing: [string, string][] = [];
  const differing: [string, string][] = [];
  for (const [rel, from] of listTree(themeSource(paths, theme), themeSkip)) {
    const target = join(out, `theme-${theme}`, rel);
    if (!existsSync(target)) missing.push([rel, from]);
    else if (Buffer.compare(readFileSync(target), readFileSync(from)) !== 0) differing.push([rel, from]);
  }
  return { missing, differing };
}

/** Copies the new theme folder. An existing folder is left alone when it matches; when it differs, --force writes `.new` files, else refuse. */
function installTheme(paths: PluginPaths, writer: SiteWriter, out: string, theme: string, force: boolean): void {
  const { missing, differing } = themeDifferences(paths, out, theme);
  if (differing.length && !force) {
    const names = differing.map(([rel]) => `theme-${theme}/${rel}`).join(", ");
    throw new UsageError(`theme-${theme}/ already exists and differs from the shipped theme (${names}); your edits are safe. Pass --force to write the shipped versions next to them as <name>.new, or keep the current theme`);
  }
  for (const [rel, from] of missing) writer.copy(from, join(`theme-${theme}`, rel));
  for (const [rel, from] of differing) writer.writeAsNew(join(`theme-${theme}`, rel), readFileSync(from));
}

/** Points the existing tsconfig's @theme alias at the theme folder, leaving every other setting as the user has it. */
function patchThemeAlias(writer: SiteWriter, out: string, theme: string): void {
  const file = join(out, TSCONFIG_FILE);
  if (!existsSync(file)) throw new Error(`${TSCONFIG_FILE} is missing in "${out}"`);
  const tsconfig = readJson<Record<string, any>>(file);
  const options = (tsconfig["compilerOptions"] ??= {});
  options["paths"] = { ...options["paths"], ...themeAlias(theme) };
  writer.write(TSCONFIG_FILE, jsonText(tsconfig));
}

export function updateSite(options: UpdateOptions): UpdateResult {
  const paths = options.paths ?? pluginPaths();
  const out = resolve(options.out);
  const previous = readSiteManifest(out);
  const profile = loadValidProfile(options.profilePath);
  const profileSite = profile["x-careerkit"]?.site;
  const theme = options.theme ?? profileSite?.theme ?? previous.theme;
  const manifest = loadThemeManifest(paths, theme);
  // A profile that says nothing about modules keeps the modules the site already has.
  const kept = Object.fromEntries((previous.modules ?? []).map((m) => [m, true])) as SiteModules;
  const modules = chooseModules(theme, options.modules, profileSite?.modules ?? kept, manifest);
  const site = buildSiteFiles(withThemeAndModules(profile, theme, modules), { url: options.url });
  const writer = new SiteWriter(out, Boolean(options.dryRun));
  const notes: string[] = [];

  if (theme !== previous.theme) {
    installTheme(paths, writer, out, theme, Boolean(options.force));
    notes.push(`theme changed from ${previous.theme} to ${theme}; theme-${previous.theme}/ was left in place, delete it when you no longer need it`);
  }
  for (const [file, contents] of Object.entries(site.files)) writer.write(file, contents);
  writeFeedCache(writer, out, site.config);
  patchThemeAlias(writer, out, theme);
  writeSiteManifest(writer, paths, theme, modules, site);
  const result: UpdateResult = { out, theme, previousTheme: previous.theme, modules, changed: writer.written.sort(), keptAsNew: writer.keptAsNew, notes };
  return options.dryRun ? { ...result, diffs: diffsOf(out, writer.pending) } : result;
}

/** Unified diffs of the pending writes against what is on disk now (the `.new` files against the file they sit next to). */
function diffsOf(out: string, pending: Map<string, Buffer>): Record<string, string> {
  const diffs: Record<string, string> = {};
  for (const [rel, contents] of [...pending].sort(([a], [b]) => a.localeCompare(b))) {
    if (contents.includes(0)) {
      diffs[rel] = `Binary file ${rel} would be written\n`;
      continue;
    }
    const existing = join(out, rel.replace(/\.new$/, ""));
    diffs[rel] = unifiedDiff(rel, existsSync(existing) ? readFileSync(existing, "utf8") : "", contents.toString("utf8"));
  }
  return diffs;
}

export function main(argv: string[]): number {
  const { strings, flags } = parseArgs(argv, {
    string: ["profile", "theme", "modules", "out", "url"],
    boolean: ["force", "with-samples", "with-tests", "update", "dry-run"],
    positionals: { max: 0 },
    usage: USAGE,
  });
  const { profile, theme, out } = strings;
  if (!profile || !out) throw new UsageError(USAGE);
  const modules = parseModules(strings["modules"]);
  if (flags["dry-run"] && !flags["update"]) throw new UsageError(`--dry-run only works with --update\n${USAGE}`);
  if (flags["update"]) {
    const dryRun = Boolean(flags["dry-run"]);
    const result = updateSite({ profilePath: profile, out, theme, modules, url: strings["url"], force: flags["force"], dryRun });
    for (const note of result.notes) console.error(`note: ${note}`);
    process.stdout.write(`${JSON.stringify({ ok: true, mode: "update", ...(dryRun ? { dryRun } : {}), ...result }, null, 2)}\n`);
    return EXIT.ok;
  }
  if (!theme) throw new UsageError(USAGE);
  const result = scaffoldSite({
    profilePath: profile,
    theme,
    out,
    modules,
    url: strings["url"],
    force: flags["force"],
    withSamples: flags["with-samples"],
    withTests: flags["with-tests"],
  });
  if (result.overwritten.length) console.error(`overwrote ${result.overwritten.length} existing file(s): ${result.overwritten.join(", ")}`);
  if (result.keptAsNew.length) console.error(`kept your edited files; the new versions are next to them: ${result.keptAsNew.join(", ")}`);
  process.stdout.write(`${JSON.stringify({ ok: true, ...result }, null, 2)}\n`);
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain(main);
