import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import mammoth from "mammoth";
import { describe, expect, it } from "vitest";
import { buildLetter } from "../src/build-letter";
import { traceLetter } from "../src/lib/claim-trace-files";
import { parseLetter } from "../src/lib/letter";

const ROOT = join(__dirname, "..", "..");
const FIX = join(ROOT, "fixtures", "jane-doe");
const RESUME = join(FIX, "sample-resume.docx");
const JD = join(FIX, "sample-jd.md");
const ANSWERS = join(FIX, "answers.md");
const CLEAN = join(FIX, "cover-letter.md");
const FAKE = join(FIX, "cover-letter-fabricated.md");
const PROFILE = join(FIX, "profile.json");
const dist = (name: string) => join(ROOT, "scripts", "dist", `${name}.mjs`);
const tmp = () => mkdtempSync(join(tmpdir(), "ck-letter-"));
const opts = { sources: [RESUME], answers: ANSWERS, jd: JD };

async function traceText(letter: string, jd = JD) {
  const dir = tmp();
  const path = join(dir, "letter.md");
  writeFileSync(path, letter);
  return traceLetter(path, { ...opts, jd });
}

describe("claim-trace", () => {
  it("passes a clean letter against the resume, answers and JD", async () => {
    const report = await traceLetter(CLEAN, opts);
    expect(report.untraced).toEqual([]);
    expect(report.ok).toBe(true);
  });

  it("traces metrics to the resume and the target company to the JD", async () => {
    const { claims } = await traceLetter(CLEAN, { sources: [RESUME], jd: JD });
    const traced = (text: string) => claims.find((c) => c.text === text)?.tracedTo;
    expect(traced("42%")).toBe("resume");
    expect(traced("Woodgrove Payments")).toBe("jd");
    expect(traced("Northwind Logistics")).toBe("resume");
  });

  it("fails the fabricated letter and names the fake metric and employer", async () => {
    const report = await traceLetter(FAKE, opts);
    expect(report.ok).toBe(false);
    expect(report.untraced.map((c) => c.text)).toEqual(expect.arrayContaining(["63%", "Litware"]));
  });

  it("flags a skill that only the JD mentions when the letter claims it", async () => {
    const letter = readFileSync(CLEAN, "utf8").replace("I build with Next.js", "my Kotlin experience and I build with Next.js");
    const report = await traceText(letter);
    expect(report.untraced).toContainEqual({ text: "Kotlin", kind: "skill", tracedTo: null });
  });

  it("flags a metric that only the JD mentions", async () => {
    const jd = join(tmp(), "jd.md");
    writeFileSync(jd, `${readFileSync(JD, "utf8")}\nOur widgets reach 97% of merchants.\n`);
    const report = await traceText(readFileSync(CLEAN, "utf8").replace("every week", "for 97% of merchants"), jd);
    expect(report.untraced.map((c) => c.text)).toContain("97%");
  });

  it("ignores the salutation and the signature name", async () => {
    const letter = readFileSync(CLEAN, "utf8").replace("Dear Woodgrove Payments Hiring Team,", "Dear Ms. Zelenko,").replace("Jane Doe\n", "Pat Q. Stranger\n");
    expect((await traceText(letter)).untraced).toEqual([]);
  });

  it("accepts an answers-only fact and traces it to the answers", async () => {
    const letter = readFileSync(CLEAN, "utf8").replace("every week", "every week, and I like warm and direct communication with 14 reviewers");
    const report = await traceText(letter);
    expect(report.claims.find((c) => c.text === "14")?.tracedTo).toBeTruthy();
  });

  it("lists JD requirements with Kotlin and Kubernetes uncovered", async () => {
    const { coverage } = await traceLetter(CLEAN, { ...opts, coverage: true });
    const by = (needle: string) => coverage!.find((c) => c.requirement.includes(needle))!;
    expect(by("Kotlin").covered).toBe(false);
    expect(by("Kubernetes").covered).toBe(false);
    expect(by("React, TypeScript").covered).toBe(true);
    expect(coverage!.length).toBe(8);
  });

  it("reads a json profile as a source", async () => {
    const report = await traceLetter(CLEAN, { sources: [PROFILE], answers: ANSWERS, jd: JD });
    expect(report.untraced).toEqual([]);
  });

  it("exits 1 and prints JSON for the fabricated letter, 0 for the clean one", () => {
    const run = (letter: string) => spawnSync("node", [dist("claim-trace"), letter, "--source", RESUME, "--answers", ANSWERS, "--jd", JD], { encoding: "utf8" });
    const clean = run(CLEAN);
    const bad = run(FAKE);
    expect([clean.status, bad.status]).toEqual([0, 1]);
    expect(JSON.parse(bad.stdout).untraced.length).toBeGreaterThan(0);
  });

  it("exits 2 when --coverage is asked without --jd", () => {
    const r = spawnSync("node", [dist("claim-trace"), CLEAN, "--source", RESUME, "--coverage"], { encoding: "utf8" });
    expect(r.status).toBe(2);
  });
});

describe("build-letter", () => {
  const DATE = "2026-12-08";
  async function build(extra: Partial<Parameters<typeof buildLetter>[0]> = {}) {
    const dir = tmp();
    const md = join(dir, "letter.md");
    cpSync(CLEAN, md);
    const out = await buildLetter({ letterPath: md, date: DATE, ...extra });
    return { dir, md, out };
  }

  it("writes a docx next to the markdown with every paragraph, sender block and date", async () => {
    const { md, out } = await build();
    expect(out).toBe(md.replace(/\.md$/, ".docx"));
    const text = (await mammoth.extractRawText({ path: out })).value;
    const { body, meta } = parseLetter(readFileSync(CLEAN, "utf8"));
    for (const para of body.split(/\n\s*\n/).flatMap((p) => p.split("\n")).map((l) => l.trim()).filter(Boolean)) {
      expect(text).toContain(para);
    }
    expect([meta.name, meta.email, "December 8, 2026", "Woodgrove Payments"].every((s) => text.includes(s!))).toBe(true);
  });

  it("uses Calibri 11, 1 inch margins and no tables, headers, footers or drawings", async () => {
    const { out } = await build();
    const zip = await JSZip.loadAsync(readFileSync(out));
    const xml = await zip.file("word/document.xml")!.async("string");
    expect(xml).not.toMatch(/<w:tbl[ >]|w:txbxContent|w:drawing/);
    expect(Object.keys(zip.files).filter((n) => /header|footer/.test(n))).toEqual([]);
    expect(xml).toMatch(/w:top="1440"/);
    expect(xml).toMatch(/w:left="1440"/);
    expect(xml).toMatch(/Calibri/);
    expect(xml).toMatch(/w:sz w:val="22"/);
  });

  it("produces identical bytes on every run", async () => {
    const a = await build();
    const b = await build();
    expect(readFileSync(a.out).equals(readFileSync(b.out))).toBe(true);
  });

  it("takes the sender block from a profile, honouring the resume privacy surface", async () => {
    const { out } = await build({ profilePath: PROFILE });
    const text = (await mammoth.extractRawText({ path: out })).value;
    expect(text).toContain("jane@example.com");
    expect(text).toContain("(555) 010-0199");
    expect(text).toContain("Springfield, CA");
  });

  it("writes to --out when given", async () => {
    const outDir = tmp();
    const { out } = await build({ outDir });
    expect(out.startsWith(outDir)).toBe(true);
    expect(existsSync(out)).toBe(true);
  });
});

describe("Phase 6 bundles run standalone", () => {
  it("claim-trace and build-letter run from a folder with no node_modules", () => {
    const dir = tmp();
    cpSync(dist("claim-trace"), join(dir, "claim-trace.mjs"));
    cpSync(dist("build-letter"), join(dir, "build-letter.mjs"));
    cpSync(CLEAN, join(dir, "letter.md"));
    cpSync(RESUME, join(dir, "resume.docx"));
    cpSync(JD, join(dir, "jd.md"));
    cpSync(ANSWERS, join(dir, "answers.md"));
    const trace = JSON.parse(execFileSync("node", [join(dir, "claim-trace.mjs"), "letter.md", "--source", "resume.docx", "--answers", "answers.md", "--jd", "jd.md"], { cwd: dir }).toString());
    expect(trace.claims.length).toBeGreaterThan(5);
    execFileSync("node", [join(dir, "build-letter.mjs"), "letter.md", "--date", "2026-12-08"], { cwd: dir });
    expect(existsSync(join(dir, "letter.docx"))).toBe(true);
  });

  it.each(["claim-trace", "build-letter"])("%s exits 2 with usage when called without arguments", (name) => {
    const r = spawnSync("node", [dist(name)], { encoding: "utf8" });
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/usage/);
  });
});
