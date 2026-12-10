// Usage: print-pdf <file.html> [--out file.pdf] [--format letter|a4]
// Prints the resume HTML twin to PDF with Playwright's Chromium and prints {"pdf": path, "pages": n} as JSON.
//
// Playwright is the one dependency that is NOT bundled (it ships browser-management code and needs a
// browser download). It is loaded at run time, and ONLY from trusted locations, first hit wins:
//   1. $CAREER_KIT_PLAYWRIGHT_DIR: an explicit folder that contains node_modules/playwright
//   2. the global npm root (`npm i -g playwright`)
//   3. node_modules in this script's own directory and its ancestors (plugin install, or the repo in development)
// The current directory is NEVER searched: a project folder you opened could plant a malicious
// node_modules/playwright that would run code the moment you print a PDF. The resolved entry file must
// also sit inside the package folder that was chosen (checked on real paths).
// Setup: npm i -g playwright && npx playwright install chromium   (or set CAREER_KIT_PLAYWRIGHT_DIR)
// Skills call: node "${CLAUDE_PLUGIN_ROOT}/scripts/dist/print-pdf.mjs" career/out/resume-<date>.html --format <letter|a4>
// Exit codes: 0 ok, 2 usage (including HTML that was not built for the pdf surface), 3 Playwright or Chromium missing, or any I/O error.
// The HTML must carry <meta name="career-kit-surface" content="pdf"> (build-resume writes it); anything else is refused.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir, platform } from "node:os";
import { createRequire } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PDFDocument } from "pdf-lib";
import { EXIT, UsageError, isMain, parseArgs, runMain } from "./lib/cli";
import { PAGE_FORMATS, isPageFormat, type PageFormat } from "./lib/preset";

const USAGE = `usage: print-pdf <file.html> [--out file.pdf] [--format ${PAGE_FORMATS.join("|")}]`;
export const INSTALL_HINT = [
  "Playwright is required to print PDFs but could not be loaded.",
  "  Install it globally: npm i -g playwright && npx playwright install chromium",
  "  or set CAREER_KIT_PLAYWRIGHT_DIR to a folder that contains node_modules/playwright.",
  "  (The current folder is deliberately not searched.)",
].join("\n");
export const BROWSER_HINT = "Chromium is not installed for Playwright. Run: npx playwright install chromium";

interface PlaywrightLike {
  chromium: {
    launch(o?: { executablePath?: string }): Promise<{
      newPage(): Promise<{
        goto(url: string): Promise<unknown>;
        addStyleTag(o: { content: string }): Promise<unknown>;
        pdf(o: { preferCSSPageSize: boolean; printBackground: boolean }): Promise<Buffer>;
      }>;
      close(): Promise<void>;
    }>;
  };
}

function globalRoot(): string | undefined {
  try {
    return execFileSync("npm", ["root", "-g"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return undefined;
  }
}

// Playwright is CommonJS: depending on how it is imported, `chromium` sits on the namespace or on `default`.
function asPlaywright(mod: unknown): PlaywrightLike {
  const m = mod as PlaywrightLike & { default?: PlaywrightLike };
  return m.chromium ? m : (m.default as PlaywrightLike);
}

/** Package folders to try, most trusted first. Never includes the current working directory. */
export function playwrightPackageDirs(scriptDir = dirname(fileURLToPath(import.meta.url))): string[] {
  const explicit = process.env.CAREER_KIT_PLAYWRIGHT_DIR;
  const global = globalRoot();
  const ancestors: string[] = [];
  for (let dir = resolve(scriptDir); ; dir = dirname(dir)) {
    ancestors.push(join(dir, "node_modules", "playwright"));
    if (dirname(dir) === dir) break;
  }
  return [explicit ? join(explicit, "node_modules", "playwright") : undefined, global ? join(global, "playwright") : undefined, ...ancestors]
    .filter((d): d is string => d !== undefined && existsSync(d));
}

/** Resolves the package's entry file and refuses one that is not inside the package folder (real paths). */
export function resolveEntry(pkgDir: string): string | undefined {
  try {
    const root = realpathSync(pkgDir);
    const entry = realpathSync(createRequire(join(pkgDir, "package.json")).resolve(pkgDir));
    return entry.startsWith(root + sep) ? entry : undefined;
  } catch {
    return undefined;
  }
}

export async function loadPlaywright(): Promise<PlaywrightLike> {
  for (const pkgDir of playwrightPackageDirs()) {
    const entry = resolveEntry(pkgDir);
    if (!entry) continue;
    try {
      return asPlaywright(await import(pathToFileURL(entry).href));
    } catch {
      // try the next location
    }
  }
  throw new Error(INSTALL_HINT);
}

const BROWSER_CACHE: Record<string, string[]> = {
  darwin: ["Library", "Caches", "ms-playwright"],
  win32: ["AppData", "Local", "ms-playwright"],
};
// Where each Playwright browser build keeps its executable, relative to its revision folder.
const EXECUTABLES = [
  "chrome-headless-shell-mac-arm64/chrome-headless-shell",
  "chrome-headless-shell-mac-x64/chrome-headless-shell",
  "chrome-headless-shell-linux64/chrome-headless-shell",
  "chrome-headless-shell-linux/chrome-headless-shell",
  "chrome-headless-shell-win64/chrome-headless-shell.exe",
];

/**
 * Newest Chromium already downloaded for any Playwright version. The pinned Playwright asks for one exact
 * revision; an older or newer cached build prints the same PDF, so use it rather than demanding a download.
 */
export function findCachedChromium(): string | undefined {
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), ...(BROWSER_CACHE[platform()] ?? [".cache", "ms-playwright"]));
  if (!existsSync(root)) return undefined;
  const revisions = readdirSync(root).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse();
  for (const rev of revisions) {
    const hit = EXECUTABLES.map((e) => join(root, rev, e)).find(existsSync);
    if (hit) return hit;
  }
  return undefined;
}

export async function launchChromium(chromium: PlaywrightLike["chromium"]) {
  try {
    return await chromium.launch();
  } catch (err) {
    const cached = findCachedChromium();
    if (cached) return chromium.launch({ executablePath: cached });
    throw new Error(`${BROWSER_HINT}\n(${(err as Error).message.split("\n")[0]})`);
  }
}

export async function pageCount(pdf: Buffer): Promise<number> {
  return (await PDFDocument.load(pdf)).getPageCount();
}

export const SURFACE_META = '<meta name="career-kit-surface" content="pdf">';
export const SURFACE_ERROR = `refusing to print: the HTML lacks ${SURFACE_META} (it was not built for the pdf privacy surface). Rebuild it with build-resume.`;

export function assertPdfSurface(htmlPath: string): void {
  if (!readFileSync(htmlPath, "utf8").includes(SURFACE_META)) throw new SurfaceError(SURFACE_ERROR);
}
export class SurfaceError extends Error {}

export async function printPdf(htmlPath: string, outPath: string, format?: PageFormat): Promise<{ pdf: string; pages: number }> {
  assertPdfSurface(htmlPath);
  const { chromium } = await loadPlaywright();
  const browser = await launchChromium(chromium);
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(resolve(htmlPath)).href);
    if (format) await page.addStyleTag({ content: `@page { size: ${format}; }` });
    const bytes = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, bytes);
    return { pdf: outPath, pages: await pageCount(bytes) };
  } finally {
    await browser.close();
  }
}

export async function main(argv: string[]): Promise<number> {
  const { strings, positionals } = parseArgs(argv, { string: ["out", "format"], positionals: { min: 1, max: 1 }, usage: USAGE });
  const file = positionals[0]!;
  const format = strings["format"];
  if (format !== undefined && !isPageFormat(format)) throw new UsageError(USAGE);
  try {
    const out = resolve(strings["out"] ?? file.replace(/\.html?$/i, "") + ".pdf");
    console.log(JSON.stringify(await printPdf(file, out, format)));
    return EXIT.ok;
  } catch (err) {
    if (err instanceof SurfaceError) throw new UsageError(`✘ ${err.message}`);
    throw err;
  }
}

if (isMain(import.meta.url)) await runMain(main);
