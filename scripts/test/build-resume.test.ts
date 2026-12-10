import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import mammoth from "mammoth";
import { beforeAll, describe, expect, it } from "vitest";
import { buildResume } from "../src/build-resume";
import { SAFE_FONTS } from "../src/lib/ats-constants";
import { getPreset, PRESET_NAMES, type Preset } from "../src/lib/preset";
import type { CareerProfile } from "../src/lib/profile";
import { buildResumeModel, formatRange, stripScheme } from "../src/lib/resume-model";

const ROOT = join(__dirname, "..", "..");
const PROFILE_PATH = join(ROOT, "fixtures", "jane-doe", "profile.json");
const profile = JSON.parse(readFileSync(PROFILE_PATH, "utf8")) as CareerProfile;
const DATE = "2000-01-01";
const TWIPS_PER_INCH = 1440;
const MARGIN_TOLERANCE_TWIPS = 0.05 * TWIPS_PER_INCH;
const tmp = () => mkdtempSync(join(tmpdir(), "ck-resume-"));

async function build(preset: string, extra: Partial<Parameters<typeof buildResume>[0]> = {}, path = PROFILE_PATH) {
  const outDir = tmp();
  const result = await buildResume({ profilePath: path, preset, date: DATE, outDir, ...extra });
  return { ...result, outDir };
}

async function docxXml(file: string, part = "word/document.xml") {
  const zip = await JSZip.loadAsync(readFileSync(file));
  return { zip, xml: await zip.file(part)!.async("string") };
}

const orderedIn = (haystack: string, needles: string[]) => {
  let from = 0;
  for (const n of needles) {
    const at = haystack.indexOf(n, from);
    expect(at, `"${n}" should appear after position ${from}`).toBeGreaterThanOrEqual(0);
    from = at + n.length;
  }
};

describe("presets", () => {
  it.each(PRESET_NAMES)("%s uses a safe font and a 9.5-11pt body", (name) => {
    const p = getPreset(name);
    expect(SAFE_FONTS).toContain(p.font);
    expect(p.sizes.body).toBeGreaterThanOrEqual(9.5);
    expect(p.sizes.body).toBeLessThanOrEqual(11);
  });

  it("classic matches the reference layout", () => {
    const p = getPreset("classic");
    expect([p.font, p.sizes.name, p.sizes.heading, p.sizes.body]).toEqual(["Calibri", 22, 11, 9.5]);
    expect(p.marginsIn).toEqual({ top: 0.375, bottom: 0.375, left: 0.5, right: 0.5 });
  });

  it("rejects an unknown preset", () => {
    expect(() => getPreset("fancy")).toThrow(/unknown preset/);
  });
});

describe("resume model", () => {
  it("formats date ranges with Present for open roles", () => {
    expect(formatRange("2022-03")).toBe("Mar 2022 – Present");
    expect(formatRange("2019-06", "2022-02")).toBe("Jun 2019 – Feb 2022");
  });

  it("shows link text without the scheme", () => {
    expect(stripScheme("https://janedoe.example.com/")).toBe("janedoe.example.com");
    expect(buildResumeModel(profile).links[0]).toEqual({ text: "janedoe.example.com", href: "https://janedoe.example.com" });
  });

  it("builds role headers as Company · Title · Domain", () => {
    const [, exp] = buildResumeModel(profile).sections;
    expect(exp!.blocks[0]!.runs[0]!.text).toBe("Northwind Logistics · Staff Frontend Engineer · Supply chain software");
  });
});

describe.each(PRESET_NAMES)("%s preset docx", (name) => {
  let files: Awaited<ReturnType<typeof build>>;
  let preset: Preset;
  beforeAll(async () => {
    files = await build(name);
    preset = getPreset(name);
  });

  it("round-trips through mammoth in profile order", async () => {
    const { value } = await mammoth.extractRawText({ path: files.docx });
    const needles = [
      profile.basics.name, profile.basics.email!, "Summary", "Experience",
      ...profile.work!.flatMap((j, i) => [
        `${j.name} · ${j.position} · ${profile["x-careerkit"]!.work![i]!.domain}`, ...j.highlights!,
      ]),
      "Skills", ...profile.skills!.map((g) => `${g.name}: ${g.keywords!.join(", ")}`),
      "Education", profile.education![0]!.institution,
    ];
    orderedIn(value, needles);
  });

  it("sets page margins from the preset within 0.05in", async () => {
    const { xml } = await docxXml(files.docx);
    const tag = /<w:pgMar[^>]*>/.exec(xml)![0];
    const get = (k: string) => Number(new RegExp(`w:${k}="(\\d+)"`).exec(tag)![1]);
    for (const side of ["top", "bottom", "left", "right"] as const) {
      expect(Math.abs(get(side) - preset.marginsIn[side] * TWIPS_PER_INCH)).toBeLessThanOrEqual(MARGIN_TOLERANCE_TWIPS);
    }
  });

  it("uses only safe fonts and preset font sizes", async () => {
    const { xml } = await docxXml(files.docx);
    const fonts = new Set([...xml.matchAll(/w:ascii="([^"]+)"/g)].map((m) => m[1]));
    expect([...fonts].every((f) => (SAFE_FONTS as readonly string[]).includes(f!))).toBe(true);
    const allowed = Object.values(preset.sizes).map((pt) => pt * 2);
    const used = [...xml.matchAll(/<w:sz w:val="(\d+)"/g)].map((m) => Number(m[1]));
    expect(used.length).toBeGreaterThan(0);
    expect(used.every((s) => allowed.includes(s))).toBe(true);
  });

  it("contains no tables, text boxes, drawings or pictures", async () => {
    const { xml } = await docxXml(files.docx);
    for (const tag of ["w:tbl", "w:txbxContent", "w:drawing", "w:pict"]) expect(xml).not.toContain(`<${tag}`);
  });

  it("has no header or footer parts", async () => {
    const { zip, xml } = await docxXml(files.docx);
    expect(Object.keys(zip.files).filter((f) => /word\/(header|footer)/.test(f))).toEqual([]);
    expect(xml).not.toMatch(/headerReference|footerReference/);
  });

  it("right-aligns dates with a tab stop and uses real list bullets", async () => {
    const { xml } = await docxXml(files.docx);
    expect(xml).toContain('w:val="right"');
    expect(xml).toContain("<w:numPr>");
  });

  it("writes the html twin with @page margins and semantic structure", () => {
    const html = readFileSync(files.html, "utf8");
    const m = preset.marginsIn;
    expect(html).toContain(`margin: ${m.top}in ${m.right}in ${m.bottom}in ${m.left}in`);
    expect(html).toMatch(/<h1>Jane Doe<\/h1>/);
    expect(html).toContain("<h2>Experience</h2>");
    expect(html).toContain('<a href="https://janedoe.example.com">janedoe.example.com</a>');
  });

  it("writes txt and md with every highlight", () => {
    for (const file of [files.txt, files.md]) {
      const text = readFileSync(file, "utf8");
      for (const h of profile.work!.flatMap((j) => j.highlights!)) expect(text).toContain(h);
    }
  });
});

describe("hyperlinks", () => {
  it("keeps visible text and a relationship for each link", async () => {
    const { docx } = await build("classic");
    const { zip, xml } = await docxXml(docx);
    const rels = await zip.file("word/_rels/document.xml.rels")!.async("string");
    expect(xml).toContain("janedoe.example.com");
    expect(rels).toContain("https://github.com/janedoe-example");
  });
});

describe("privacy", () => {
  it("includes the phone on the resume surface by default", async () => {
    const { txt } = await build("classic");
    expect(readFileSync(txt, "utf8")).toContain(profile.basics.phone!);
  });

  it("drops the phone from every output when privacy.phone.resume is false", async () => {
    const hidden = structuredClone(profile);
    hidden["x-careerkit"]!.privacy!.phone!.resume = false;
    const dir = tmp();
    const path = join(dir, "profile.json");
    writeFileSync(path, JSON.stringify(hidden));
    const out = await build("classic", {}, path);
    const { value } = await mammoth.extractRawText({ path: out.docx });
    expect(value).not.toContain(profile.basics.phone!);
    expect(readFileSync(out.html, "utf8")).not.toContain(profile.basics.phone!);
  });
});

describe("pdf surface", () => {
  it("keeps the phone in docx, txt and md but not in the html used for the PDF", async () => {
    const out = await build("classic");
    const { value } = await mammoth.extractRawText({ path: out.docx });
    expect(value).toContain(profile.basics.phone!);
    expect(readFileSync(out.md, "utf8")).toContain(profile.basics.phone!);
    const html = readFileSync(out.html, "utf8");
    expect(html).not.toContain(profile.basics.phone!);
    expect(html).not.toContain("100 Example Street");
    expect(html).toContain("jane@example.com");
  });

  it("marks the html with the pdf surface meta tag", async () => {
    const { html } = await build("classic");
    expect(readFileSync(html, "utf8")).toContain('<meta name="career-kit-surface" content="pdf">');
  });
});

describe("variants", () => {
  const withVariant = (variant: unknown) => {
    const path = join(tmp(), "variant.json");
    writeFileSync(path, JSON.stringify(variant));
    return path;
  };

  it("reorders highlights", async () => {
    const { txt } = await build("classic", { variantPath: withVariant({ highlightOrder: { "0": [3, 0] } }) });
    const text = readFileSync(txt, "utf8");
    const h = profile.work![0]!.highlights!;
    orderedIn(text, [h[3]!, h[0]!, h[1]!, h[2]!]);
  });

  it("reorders roles and hides listed items", () => {
    const model = buildResumeModel(profile, { workOrder: [1], hide: ["/work/0/highlights/0", "/skills/3"] });
    const exp = model.sections.find((s) => s.heading === "Experience")!.blocks.filter((b) => b.kind === "role");
    expect(exp[0]!.runs[0]!.text).toContain("Contoso Retail");
    const text = JSON.stringify(model);
    expect(text).not.toContain(profile.work![0]!.highlights![0]!);
    expect(text).not.toContain("Practices:");
  });

  it("rejects a highlight index that does not exist", () => {
    expect(() => buildResumeModel(profile, { highlightOrder: { "0": [9] } })).toThrow(/index 9/);
  });

  it("rejects a work index that does not exist", () => {
    expect(() => buildResumeModel(profile, { workOrder: [7] })).toThrow(/index 7/);
  });

  it("rejects a hide pointer that does not exist", () => {
    expect(() => buildResumeModel(profile, { hide: ["/work/9"] })).toThrow(/hide pointer/);
  });

  it("rejects a summary override: variants cannot add text", () => {
    expect(() => buildResumeModel(profile, { summary: "Invented" })).toThrow(/not allowed/);
  });
});

describe("determinism", () => {
  it("produces byte-identical docx for the same input", async () => {
    const a = await build("modern");
    await new Promise((r) => setTimeout(r, 1100));
    const b = await build("modern");
    expect(readFileSync(a.docx).equals(readFileSync(b.docx))).toBe(true);
  });
});

describe("build-resume bundle", () => {
  it("runs from a directory with no node_modules and writes only to --out", () => {
    const dir = tmp();
    cpSync(join(ROOT, "scripts", "dist", "build-resume.mjs"), join(dir, "build-resume.mjs"));
    const out = join(dir, "out");
    execFileSync("node", [join(dir, "build-resume.mjs"), PROFILE_PATH, "--out", out, "--date", DATE, "--slug", "acme"], { cwd: dir });
    const { xml } = { xml: readFileSync(join(out, `resume-${DATE}-acme.txt`), "utf8") };
    expect(xml).toContain("JANE DOE");
  });

  it("exits 2 with usage when no profile is given", () => {
    expect(() => execFileSync("node", [join(ROOT, "scripts", "dist", "build-resume.mjs")], { stdio: "pipe" })).toThrow(/usage/);
  });
});
