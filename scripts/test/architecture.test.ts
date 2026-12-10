import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { describe, expect, it, vi } from "vitest";
import { main as buildMain } from "../src/build-resume";
import { buildResume } from "../src/build-resume";
import { execute } from "../src/lib/cli";
import { readDocumentText, readResume } from "../src/lib/read-text";
import { main as validateMain } from "../src/validate-profile";

const FIX = join(__dirname, "..", "..", "fixtures", "jane-doe");
const PROFILE = join(FIX, "profile.json");
const tmp = () => mkdtempSync(join(tmpdir(), "ck-arch-"));
const quiet = async <T>(run: () => Promise<T>): Promise<T> => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    return await run();
  } finally {
    spy.mockRestore();
  }
};

describe("A2 page size", () => {
  const A4_WIDTH_TWIPS = 11909;
  const LETTER_WIDTH_TWIPS = 12240;

  async function pageWidth(docx: string): Promise<number> {
    const xml = await (await JSZip.loadAsync(readFileSync(docx))).file("word/document.xml")!.async("string");
    return Number(/<w:pgSz[^>]*w:w="(\d+)"/.exec(xml)![1]);
  }

  it("--format a4 sets the docx page size and the html @page", async () => {
    const out = tmp();
    const result = await buildResume({ profilePath: PROFILE, outDir: out, date: "2000-01-01", format: "a4" });
    expect(await pageWidth(result.docx)).toBe(A4_WIDTH_TWIPS);
    expect(readFileSync(result.html, "utf8")).toMatch(/@page \{ size: A4;/);
  });

  it("keeps the preset's page when --format is not given", async () => {
    const out = tmp();
    const result = await buildResume({ profilePath: PROFILE, outDir: out, date: "2000-01-01" });
    expect(await pageWidth(result.docx)).toBe(LETTER_WIDTH_TWIPS);
  });

  it("rejects an unknown --format with exit 2", async () => {
    expect(await quiet(() => execute(() => buildMain([PROFILE, "--format", "legal"])))).toBe(2);
  });
});

describe("A3 exit codes", () => {
  it("validate-profile: unreadable file is 3, invalid profile is 1", async () => {
    expect(await quiet(() => execute(() => validateMain([join(tmp(), "missing.json")])))).toBe(3);
    const bad = join(tmp(), "bad.json");
    writeFileSync(bad, JSON.stringify({ basics: {} }));
    expect(await quiet(() => execute(() => validateMain([bad])))).toBe(1);
  });

  it("build-resume: a missing profile is a runtime error (3)", async () => {
    expect(await quiet(() => execute(() => buildMain([join(tmp(), "missing.json")])))).toBe(3);
  });
});

describe("A6 read-text", () => {
  it("reads a docx as ordered structure and as plain text", async () => {
    const docx = join(FIX, "sample-resume.docx");
    expect((await readResume(docx)).sections.length).toBeGreaterThan(1);
    expect(await readDocumentText(docx)).toContain("Northwind");
  });

  it("reads json strings without the x-careerkit bookkeeping, and txt as it is", async () => {
    const text = await readDocumentText(PROFILE);
    expect(text).toContain("Contoso Retail");
    expect(text).not.toContain("sample-resume.docx#");
    const txt = join(tmp(), "a.txt");
    writeFileSync(txt, "plain words");
    expect(await readDocumentText(txt)).toBe("plain words");
  });
});

describe("A9 reference checks in dev/frontmatter-check.mjs", () => {
  const checker = join(__dirname, "..", "..", "dev", "frontmatter-check.mjs");

  function project(skillBody: string, planned = ""): string {
    const dir = tmp();
    mkdirSync(join(dir, "skills", "demo"), { recursive: true });
    mkdirSync(join(dir, "dev"), { recursive: true });
    mkdirSync(join(dir, "references"), { recursive: true });
    mkdirSync(join(dir, "scripts", "dist"), { recursive: true });
    writeFileSync(join(dir, "references", "real.md"), "x");
    writeFileSync(join(dir, "scripts", "dist", "real.mjs"), "x");
    writeFileSync(join(dir, "dev", "planned-skills.txt"), planned);
    writeFileSync(join(dir, "skills", "demo", "SKILL.md"), `---\nname: demo\ndescription: d\n---\n${skillBody}\n`);
    return dir;
  }
  const run = (cwd: string) => spawnSync("node", [checker], { cwd, encoding: "utf8" });

  it("passes when every reference resolves", () => {
    const dir = project('Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/dist/real.mjs"`, read `${CLAUDE_PLUGIN_ROOT}/references/real.md`, then /career-kit:demo.');
    expect(run(dir).status).toBe(0);
  });

  it("fails on a missing script, a missing reference file and an unknown skill", () => {
    const dir = project("Use scripts/dist/ghost.mjs and `${CLAUDE_PLUGIN_ROOT}/references/ghost.md` and /career-kit:website.");
    const result = run(dir);
    expect(result.status).toBe(1);
    expect(result.stdout).toMatch(/ghost\.mjs/);
    expect(result.stdout).toMatch(/references\/ghost\.md/);
    expect(result.stdout).toMatch(/career-kit:website/);
  });

  it("allows a skill listed in planned-skills.txt", () => {
    const dir = project("Later: /career-kit:website.", "# planned\nwebsite\n");
    expect(run(dir).status).toBe(0);
  });
});
