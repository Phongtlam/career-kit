import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { beforeAll, describe, expect, it } from "vitest";
import { main as atsMain } from "../src/ats-check";
import { execute } from "../src/lib/cli";
import { buildResume } from "../src/build-resume";
import { checkFile, scoreFindings } from "../src/lib/ats";
import { recoverPdfBullets } from "../src/lib/ats-text";
import { PRESET_NAMES } from "../src/lib/preset";

const ROOT = join(__dirname, "..", "..");
const PROFILE = join(ROOT, "fixtures", "jane-doe", "profile.json");
const BAD = join(ROOT, "fixtures", "bad", "table-resume.docx");
const tmp = () => mkdtempSync(join(tmpdir(), "ck-ats-"));
const ids = (r: { findings: { id: string }[] }) => r.findings.map((f) => f.id);

const built: Record<string, { docx: string; txt: string }> = {};
beforeAll(async () => {
  for (const preset of PRESET_NAMES) {
    built[preset] = await buildResume({ profilePath: PROFILE, preset, date: "2000-01-01", outDir: tmp() });
  }
});

async function writeTxt(content: string): Promise<string> {
  const path = join(tmp(), "resume.txt");
  writeFileSync(path, content);
  return path;
}

const GOOD_TXT = `JANE DOE
jane@example.com | (555) 010-0199

SUMMARY
Engineer.

EXPERIENCE
Northwind | Staff Engineer | Mar 2022 – Present
- Led a team of 6 engineers and cut page load time 42% across the tracking app.
- Built a shared component library adopted by 9 teams, reducing duplicate code.
- Ran a mentoring program for 5 engineers and promoted 3 of them within a year.

EDUCATION
State University | B.S. | Sep 2010 – May 2014

SKILLS
Languages: TypeScript
`;

describe("scoring", () => {
  it("starts at 100, subtracts 25 per blocking and 3 per warning, floors at 0", () => {
    const f = (severity: "blocking" | "warn") => ({ id: "x", severity, message: "", fix: "" });
    expect(scoreFindings([])).toBe(100);
    expect(scoreFindings([f("blocking"), f("warn"), f("warn")])).toBe(69);
    expect(scoreFindings(Array.from({ length: 5 }, () => f("blocking")))).toBe(0);
  });
});

describe("Jane Doe presets", () => {
  it.each(PRESET_NAMES)("%s docx scores at least 90 with no blocking findings", async (preset) => {
    const report = await checkFile(built[preset]!.docx);
    expect(report.findings.filter((f) => f.severity === "blocking")).toEqual([]);
    expect(report.score).toBeGreaterThanOrEqual(90);
  });

  it.each(PRESET_NAMES)("%s txt scores at least 90 with no blocking findings", async (preset) => {
    const report = await checkFile(built[preset]!.txt);
    expect(report.findings.filter((f) => f.severity === "blocking")).toEqual([]);
    expect(report.score).toBeGreaterThanOrEqual(90);
  });

  it("reports stats for a docx", async () => {
    const { stats } = await checkFile(built.classic!.docx);
    expect(stats).toMatchObject({ format: "docx", bodyPt: 9.5, fonts: ["Calibri"] });
    expect(stats.bullets).toBeGreaterThan(10);
  });
});

describe("structural docx checks (bad fixture)", () => {
  let report: Awaited<ReturnType<typeof checkFile>>;
  beforeAll(async () => {
    report = await checkFile(BAD);
  });

  it.each(["table", "textbox", "header-footer"])("flags %s as blocking", (id) => {
    expect(report.findings.find((f) => f.id === id)?.severity).toBe("blocking");
  });

  it("flags the unsafe font and oversized body text", () => {
    expect(ids(report)).toEqual(expect.arrayContaining(["font-unsafe", "body-size"]));
  });

  it("mentions contact details when the header holds them", () => {
    expect(report.findings.find((f) => f.id === "header-footer")?.message).toMatch(/contact|email|phone/i);
  });

  it("scores low and gives a fix for every finding", () => {
    expect(report.score).toBeLessThan(50);
    for (const f of report.findings) expect(f.fix.length).toBeGreaterThan(5);
  });
});

describe("text-level checks", () => {
  it("passes a clean text resume", async () => {
    const report = await checkFile(await writeTxt(GOOD_TXT));
    expect(report.findings.filter((f) => f.severity === "blocking")).toEqual([]);
  });

  it.each([
    ["Experience", "EXPERIENCE", "heading-experience", "blocking"],
    ["Education", "EDUCATION", "heading-education", "blocking"],
    ["Skills", "SKILLS", "heading-skills", "blocking"],
    ["Summary", "SUMMARY", "heading-summary", "warn"],
  ])("flags a missing %s heading", async (_name, heading, id, severity) => {
    const report = await checkFile(await writeTxt(GOOD_TXT.replace(heading, "STUFF")));
    expect(report.findings.find((f) => f.id === id)?.severity).toBe(severity);
  });

  it("flags a missing email as blocking and a missing phone as a warning", async () => {
    const noEmail = await checkFile(await writeTxt(GOOD_TXT.replace("jane@example.com | ", "")));
    expect(noEmail.findings.find((f) => f.id === "contact-email")?.severity).toBe("blocking");
    const noPhone = await checkFile(await writeTxt(GOOD_TXT.replace(" | (555) 010-0199", "")));
    expect(noPhone.findings.find((f) => f.id === "contact-phone")?.severity).toBe("warn");
  });

  it("flags mixed date formats", async () => {
    const mixed = GOOD_TXT.replace("Sep 2010 – May 2014", "09/2010 – 05/2014");
    expect(ids(await checkFile(await writeTxt(mixed)))).toContain("date-format");
    expect(ids(await checkFile(await writeTxt(GOOD_TXT)))).not.toContain("date-format");
  });

  it("flags bullets that are too long or too short", async () => {
    const long = `- ${"Improved the platform and the pipeline for everyone involved. ".repeat(5)}`;
    const report = await checkFile(await writeTxt(`${GOOD_TXT}\n${long}\n- Did stuff\n`));
    expect(ids(report)).toEqual(expect.arrayContaining(["bullet-long", "bullet-short"]));
  });

  it("flags bullets that start with weak phrases", async () => {
    const weak = GOOD_TXT.replace("- Built a shared", "- Responsible for a shared");
    expect(ids(await checkFile(await writeTxt(weak)))).toContain("bullet-weak-start");
  });

  it("flags a low share of bullets with numbers", async () => {
    const bulletLines = GOOD_TXT.split("\n").map((l) => (l.startsWith("- ") ? l.replace(/\d+%?/g, "many") : l));
    const plain = bulletLines.join("\n");
    expect(ids(await checkFile(await writeTxt(plain)))).toContain("metrics-low");
    expect(ids(await checkFile(await writeTxt(GOOD_TXT)))).not.toContain("metrics-low");
  });
});

describe("pdf input", () => {
  async function makePdf(lines: string[], pages = 1): Promise<string> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const perPage = Math.ceil(lines.length / pages);
    for (let p = 0; p < pages; p++) {
      const page = doc.addPage();
      lines.slice(p * perPage, (p + 1) * perPage).forEach((text, i) => page.drawText(text, { x: 40, y: 740 - i * 16, size: 10, font }));
    }
    const path = join(tmp(), "resume.pdf");
    writeFileSync(path, await doc.save());
    return path;
  }
  const lines = GOOD_TXT.split("\n").filter(Boolean).map((l) => l.replace(/[–]/g, "-").replace(/^- /, "• "));

  it("reads text and counts pages", async () => {
    const report = await checkFile(await makePdf(lines));
    expect(report.stats).toMatchObject({ format: "pdf", pages: 1 });
    expect(report.findings.filter((f) => f.severity === "blocking")).toEqual([]);
  });

  it("warns when the resume runs past two pages", async () => {
    const report = await checkFile(await makePdf(lines, 3));
    expect(report.stats.pages).toBe(3);
    expect(ids(report)).toContain("page-count");
  });
});

describe("recoverPdfBullets", () => {
  const para = (text: string, isBullet = false) => ({ text, isBullet, links: [] });
  const section = (paragraphs: ReturnType<typeof para>[]) => ({ preamble: [], sections: [{ heading: "Experience", paragraphs }] });
  const texts = (r: ReturnType<typeof recoverPdfBullets>) => r.sections[0]!.paragraphs.map((p) => [p.text, p.isBullet]);

  it("rebuilds bullets after a dated role line and joins wrapped lines", () => {
    const result = recoverPdfBullets(section([
      para("Northwind · Staff Engineer Mar 2022 – Present"),
      para("Led a team of six engineers and cut page load"),
      para("time by 42%."),
      para("Mentored five engineers."),
    ]));
    expect(texts(result)).toEqual([
      ["Northwind · Staff Engineer Mar 2022 – Present", false],
      ["Led a team of six engineers and cut page load time by 42%.", true],
      ["Mentored five engineers.", true],
    ]);
  });

  it("joins lines after an explicit glyph bullet", () => {
    const result = recoverPdfBullets(section([para("Led a team", true), para("of engineers."), para("Built a thing.", true)]));
    expect(texts(result)).toEqual([["Led a team of engineers.", true], ["Built a thing.", true]]);
  });

  it("leaves sections without roles alone", () => {
    const result = recoverPdfBullets(section([para("Languages: TypeScript, Python")]));
    expect(texts(result)).toEqual([["Languages: TypeScript, Python", false]]);
  });
});

describe("ats-check CLI", () => {
  it("prints JSON and exits 0 even when findings exist", async () => {
    const logs: string[] = [];
    const spy = (msg: string) => logs.push(msg);
    const original = console.log;
    console.log = spy;
    try {
      expect(await atsMain([BAD])).toBe(0);
    } finally {
      console.log = original;
    }
    expect(JSON.parse(logs.join("\n")).score).toBeLessThan(50);
  });

  it("exits 2 on a usage error and 3 on an unreadable file", async () => {
    const err = console.error;
    console.error = () => {};
    try {
      expect(await execute(() => atsMain([]))).toBe(2);
      expect(await execute(() => atsMain([join(tmp(), "nope.docx")]))).toBe(3);
      expect(await execute(() => atsMain([join(ROOT, "README.md")]))).toBe(2);
    } finally {
      console.error = err;
    }
  });
});

it("reads the generated docx as valid utf8 zip", () => {
  expect(readFileSync(BAD).subarray(0, 2).toString()).toBe("PK");
});
