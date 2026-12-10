import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildResume } from "../src/build-resume";
import { SURFACE_META, launchChromium, loadPlaywright, playwrightPackageDirs, printPdf, resolveEntry } from "../src/print-pdf";

const ROOT = join(__dirname, "..", "..");
const PROFILE = join(ROOT, "fixtures", "jane-doe", "profile.json");

async function browserAvailable(): Promise<boolean> {
  try {
    const { chromium } = await loadPlaywright();
    await (await launchChromium(chromium)).close();
    return true;
  } catch {
    return false;
  }
}

const available = await browserAvailable();
if (!available) console.warn("print-pdf tests skipped: Playwright or its Chromium is not available (run: npx playwright install chromium)");

describe.skipIf(!available)("print-pdf", () => {
  it("prints the Jane Doe classic resume to exactly one page", async () => {
    const outDir = mkdtempSync(join(tmpdir(), "ck-pdf-"));
    const { html } = await buildResume({ profilePath: PROFILE, preset: "classic", date: "2000-01-01", outDir });
    const result = await printPdf(html, join(outDir, "resume.pdf"));
    expect(result.pages).toBe(1);
    expect(existsSync(result.pdf)).toBe(true);
  });

  it("keeps modern and compact on one page too", async () => {
    for (const preset of ["modern", "compact"]) {
      const outDir = mkdtempSync(join(tmpdir(), "ck-pdf-"));
      const { html } = await buildResume({ profilePath: PROFILE, preset, date: "2000-01-01", outDir });
      expect((await printPdf(html, join(outDir, "r.pdf"), "a4")).pages).toBe(1);
    }
  });

  it("the bundle runs from a temp dir and reports JSON {pdf, pages}", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ck-pdf-bundle-"));
    const { html } = await buildResume({ profilePath: PROFILE, preset: "classic", date: "2000-01-01", outDir: dir });
    cpSync(join(ROOT, "scripts", "dist", "print-pdf.mjs"), join(dir, "print-pdf.mjs"));
    // No node_modules next to the copy: Playwright is resolved from the global npm root or CAREER_KIT_PLAYWRIGHT_DIR.
    const out = execFileSync("node", [join(dir, "print-pdf.mjs"), html], {
      cwd: dir,
      encoding: "utf8",
      env: { ...process.env, CAREER_KIT_PLAYWRIGHT_DIR: join(ROOT, "scripts") },
    });
    expect(JSON.parse(out).pages).toBe(1);
  });
});

describe("playwright resolution", () => {
  it("never loads a playwright package planted in the current directory", () => {
    const cwd = mkdtempSync(join(tmpdir(), "ck-plant-"));
    const marker = join(cwd, "PWNED");
    const pkg = join(cwd, "node_modules", "playwright");
    mkdirSync(pkg, { recursive: true });
    writeFileSync(join(pkg, "package.json"), '{"name":"playwright","main":"index.js"}');
    writeFileSync(join(pkg, "index.js"), `require("fs").writeFileSync(${JSON.stringify(marker)}, "x"); module.exports = {};`);
    const bin = mkdtempSync(join(tmpdir(), "ck-bin-"));
    cpSync(join(ROOT, "scripts", "dist", "print-pdf.mjs"), join(bin, "print-pdf.mjs"));
    const html = join(bin, "r.html");
    writeFileSync(html, `<html><head>${SURFACE_META}</head><body>x</body></html>`);
    try {
      execFileSync("node", [join(bin, "print-pdf.mjs"), html], { cwd, stdio: "pipe", env: { ...process.env, CAREER_KIT_PLAYWRIGHT_DIR: "" } });
    } catch {
      // failing to find Playwright is fine; loading the planted one is not
    }
    expect(existsSync(marker)).toBe(false);
  });

  it("does not list the current directory among the candidates", () => {
    const cwd = mkdtempSync(join(tmpdir(), "ck-cwd-"));
    mkdirSync(join(cwd, "node_modules", "playwright"), { recursive: true });
    const prev = process.cwd();
    process.chdir(cwd);
    try {
      expect(playwrightPackageDirs().some((d) => realpathSync(d).startsWith(realpathSync(cwd)))).toBe(false);
    } finally {
      process.chdir(prev);
    }
  });

  it("rejects an entry that resolves outside the package folder", () => {
    const base = mkdtempSync(join(tmpdir(), "ck-escape-"));
    const pkg = join(base, "pkg");
    mkdirSync(pkg);
    writeFileSync(join(base, "evil.js"), "module.exports = {};");
    writeFileSync(join(pkg, "package.json"), '{"name":"playwright","main":"../evil.js"}');
    expect(resolveEntry(pkg)).toBeUndefined();
  });
});

describe("print-pdf surface guard", () => {
  it("refuses html that was not built for the pdf surface (exit 2)", () => {
    const f = join(mkdtempSync(join(tmpdir(), "ck-pdf-guard-")), "x.html");
    writeFileSync(f, "<html><head></head><body>(555) 010-0199</body></html>");
    let code = 0;
    let stderr = "";
    try {
      execFileSync("node", [join(ROOT, "scripts", "dist", "print-pdf.mjs"), f], { stdio: "pipe" });
    } catch (e) {
      code = (e as { status: number }).status;
      stderr = String((e as { stderr: Buffer }).stderr);
    }
    expect(code).toBe(2);
    expect(stderr).toMatch(/career-kit-surface/);
  });
});

describe("print-pdf usage", () => {
  it("exits 2 with usage for a bad --format", () => {
    expect(() => execFileSync("node", [join(ROOT, "scripts", "dist", "print-pdf.mjs"), "x.html", "--format", "legal"], { stdio: "pipe" })).toThrow(/usage/);
  });
});
