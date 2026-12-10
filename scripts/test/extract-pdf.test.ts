import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { extractPdf } from "../src/extract-pdf";

const LINES = [
  "Jane Doe",
  "SUMMARY",
  "Senior engineer who ships accessible web products.",
  "EXPERIENCE",
  "Northwind Logistics - Staff Frontend Engineer",
  "• Led a 6-engineer team rebuilding the shipment tracking app.",
  "- Mentored 5 engineers to promotion.",
  "SKILLS",
  "Languages: TypeScript, Python",
];
const LEFT = 50;
const TOP = 740;
const LEADING = 16;
const SIZE = 11;

let pdfPath = "";
beforeAll(async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([612, 792]);
  LINES.forEach((line, i) => page.drawText(line, { x: LEFT, y: TOP - i * LEADING, size: SIZE, font }));
  pdfPath = join(mkdtempSync(join(tmpdir(), "ck-pdf-")), "resume.pdf");
  writeFileSync(pdfPath, await doc.save());
});

describe("extractPdf", () => {
  it("groups lines under all-caps headings in reading order", async () => {
    const { preamble, sections } = await extractPdf(pdfPath);
    expect(preamble.map((p) => p.text)).toEqual(["Jane Doe"]);
    expect(sections.map((s) => s.heading)).toEqual(["SUMMARY", "EXPERIENCE", "SKILLS"]);
  });

  it("marks lines starting with a bullet glyph or dash as bullets and strips the marker", async () => {
    const { sections } = await extractPdf(pdfPath);
    const bullets = sections[1]!.paragraphs.filter((p) => p.isBullet).map((p) => p.text);
    expect(bullets).toEqual(["Led a 6-engineer team rebuilding the shipment tracking app.", "Mentored 5 engineers to promotion."]);
  });

  it("keeps plain lines as non-bullets", async () => {
    const { sections } = await extractPdf(pdfPath);
    expect(sections[2]!.paragraphs).toEqual([{ text: "Languages: TypeScript, Python", isBullet: false, links: [] }]);
  });
});

describe("extract-pdf bundle", () => {
  it("runs from a directory with no node_modules", () => {
    const dist = join(__dirname, "..", "dist", "extract-pdf.mjs");
    const dir = mkdtempSync(join(tmpdir(), "ck-bundle-"));
    cpSync(dist, join(dir, "extract-pdf.mjs"));
    const out = execFileSync("node", [join(dir, "extract-pdf.mjs"), pdfPath], { cwd: dir, encoding: "utf8" });
    expect(JSON.parse(out).sections[0].heading).toBe("SUMMARY");
  });

  it("works on a runtime without Promise.withResolvers (Node 20)", () => {
    const dist = join(__dirname, "..", "dist", "extract-pdf.mjs");
    const hideIt = "data:text/javascript,delete%20Promise.withResolvers";
    const out = execFileSync("node", ["--import", hideIt, dist, pdfPath], { encoding: "utf8" });
    expect(JSON.parse(out).sections[0].heading).toBe("SUMMARY");
  });
});
