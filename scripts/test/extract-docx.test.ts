import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extractDocx, htmlToBlocks } from "../src/extract-docx";
import type { CareerProfile } from "../src/lib/profile";
import { groupIntoSections, isHeadingText, type ExtractedSection } from "../src/lib/resume-shape";

const FIXTURES = join(__dirname, "..", "..", "fixtures", "jane-doe");
const profile = JSON.parse(readFileSync(join(FIXTURES, "profile.json"), "utf8")) as CareerProfile;
const resumePath = join(FIXTURES, "sample-resume.docx");

const find = (sections: ExtractedSection[], name: string) =>
  sections.find((s) => s.heading.toLowerCase() === name);

describe("extractDocx on the Jane Doe sample resume", () => {
  it("returns the sections in document order", async () => {
    const { sections } = await extractDocx(resumePath);
    expect(sections.map((s) => s.heading.toLowerCase())).toEqual(["summary", "experience", "skills", "education"]);
  });

  it("recovers every role header line in order", async () => {
    const { sections } = await extractDocx(resumePath);
    const headers = find(sections, "experience")!.paragraphs.filter((p) => !p.isBullet).map((p) => p.text);
    expect(headers).toHaveLength(profile.work!.length);
    profile.work!.forEach((job, i) => {
      expect(headers[i]).toContain(job.name);
      expect(headers[i]).toContain(job.position);
    });
  });

  it("recovers every highlight as a bullet, in order", async () => {
    const { sections } = await extractDocx(resumePath);
    const bullets = find(sections, "experience")!.paragraphs.filter((p) => p.isBullet).map((p) => p.text);
    expect(bullets).toEqual(profile.work!.flatMap((job) => job.highlights!));
  });

  it("recovers every skill group line", async () => {
    const { sections } = await extractDocx(resumePath);
    const lines = find(sections, "skills")!.paragraphs.map((p) => p.text);
    expect(lines).toEqual(profile.skills!.map((g) => `${g.name}: ${g.keywords!.join(", ")}`));
  });

  it("recovers the education line", async () => {
    const { sections } = await extractDocx(resumePath);
    const [line] = find(sections, "education")!.paragraphs;
    const [edu] = profile.education!;
    expect(line!.text).toContain(edu!.institution);
    expect(line!.text).toContain(edu!.area);
  });

  it("recovers the summary and the contact and link lines in the preamble", async () => {
    const { preamble, sections } = await extractDocx(resumePath);
    const text = preamble.map((p) => p.text).join("\n");
    expect(find(sections, "summary")!.paragraphs[0]!.text).toBe(profile.basics.summary);
    expect(preamble[0]!.text).toBe(profile.basics.name);
    expect(text).toContain(profile.basics.email);
    for (const url of [profile.basics.url!, ...profile.basics.profiles!.map((p) => p.url)]) {
      expect(text).toContain(url.replace("https://", ""));
    }
  });
});

describe("htmlToBlocks", () => {
  it("reads href and text of anchors and decodes entities", () => {
    const [block] = htmlToBlocks('<p>See <a href="https://x.example.com/a?b=1&amp;c=2">my &amp; site</a></p>');
    expect(block!.links).toEqual([{ text: "my & site", href: "https://x.example.com/a?b=1&c=2" }]);
    expect(block!.text).toBe("See my & site");
  });

  it("treats list items as bullets and h-tags as headings", () => {
    const blocks = htmlToBlocks("<h2>Work</h2><ul><li>Did a thing</li></ul>");
    expect(blocks.map((b) => [b.isBullet, b.styledHeading])).toEqual([[false, true], [true, false]]);
  });
});

describe("heading detection", () => {
  it("accepts short all-caps lines and common section names, rejects sentences", () => {
    expect(isHeadingText("WORK EXPERIENCE")).toBe(true);
    expect(isHeadingText("Education")).toBe(true);
    expect(isHeadingText("Senior engineer with 10+ years building things.")).toBe(false);
  });

  it("never turns a bullet into a heading", () => {
    const { sections, preamble } = groupIntoSections([{ text: "SKILLS", isBullet: true, links: [] }]);
    expect(sections).toEqual([]);
    expect(preamble).toHaveLength(1);
  });
});

describe("extract-docx bundle", () => {
  it("runs from a directory with no node_modules", () => {
    const dir = mkdtempSync(join(tmpdir(), "ck-docx-bundle-"));
    cpSync(join(__dirname, "..", "dist", "extract-docx.mjs"), join(dir, "extract-docx.mjs"));
    const out = execFileSync("node", [join(dir, "extract-docx.mjs"), resumePath], { cwd: dir, encoding: "utf8" });
    expect(JSON.parse(out).sections.map((s: { heading: string }) => s.heading)).toContain("Experience");
  });
});
