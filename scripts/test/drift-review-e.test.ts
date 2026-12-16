// Review round E: resume layouts, localised dates, entry pairing and url matching in drift.
import { mkdtempSync, readFileSync, truncateSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { detectDrift } from "../src/lib/drift-compare";
import { normalizeDate } from "../src/lib/drift-norm";
import { parseTxt } from "../src/lib/ats-text";
import { readJsonFile, readResumeFile } from "../src/lib/drift-sources";
import { MAX_PDF_PAGES, extractPdfBuffer } from "../src/lib/pdf-text";
import { readDocumentText } from "../src/lib/read-text";
import { MAX_INPUT_BYTES } from "../src/lib/zip-guard";
import { loadProfile } from "../src/lib/profile-load";
import { type CareerProfile } from "../src/lib/profile";

const FIXTURES = join(__dirname, "..", "..", "fixtures", "jane-doe");
const jane = (): CareerProfile => loadProfile(join(FIXTURES, "profile.json"));
const resumeDrift = (name: string, profile = jane()) =>
  detectDrift(profile, [{ source: "resume", surface: "resume", doc: parseTxt(readFileSync(join(FIXTURES, "drift", name), "utf8")) }]).items.map((i) => `${i.kind}:${i.path}`);

describe("localised dates", () => {
  it.each([
    ["Mär 2022", "2022-03"], ["Mai 2019", "2019-05"], ["Sept. 2016", "2016-09"], ["Juni 2019", "2019-06"], ["juin 2019", "2019-06"],
    ["juil. 2019", "2019-07"], ["dic 2020", "2020-12"], ["Dez 2020", "2020-12"], ["ago 2018", "2018-08"], ["août 2018", "2018-08"],
    ["mrt 2021", "2021-03"], ["maart 2021", "2021-03"], ["giu 2017", "2017-06"], ["heute", "open"], ["présent", "open"], ["actualidad", "open"], ["oggi", "open"], ["heden", "open"], ["atual", "open"],
  ])("reads %s as %s", (raw, expected) => {
    expect(normalizeDate(raw)).toBe(expected);
  });

  it("reads a resume with German month names and 'heute' as the profile's dates", () => {
    expect(resumeDrift("german-dates.txt")).toEqual([]);
  });
});

describe("resume layouts", () => {
  it("accepts the company on one line and the position with the dates on the next", () => {
    expect(resumeDrift("company-then-position-lines.txt")).toEqual([]);
  });

  it("accepts the position before the company", () => {
    expect(resumeDrift("position-before-company.txt")).toEqual([]);
  });

  it("does not take a 'City, ST' line for the label; the missing label is reported instead", () => {
    expect(resumeDrift("location-second-line.txt")).toEqual(["missing:/basics/label"]);
  });

  it("does not report dates as different when the resume line has no readable date range", () => {
    const doc = parseTxt("JANE DOE\nSpringfield, CA | jane@example.com\n\nEXPERIENCE\nNorthwind Logistics · Staff Frontend Engineer\n- Led a team.\n");
    const items = detectDrift(jane(), [{ source: "resume", surface: "resume", doc }]).items;
    expect(items.filter((i) => i.path.includes("Date"))).toEqual([]);
  });
});

describe("repeated companies", () => {
  it("pairs entries of the same company and position by start date, whatever their order", () => {
    const profile = jane();
    const contoso = profile.work!.find((w) => w.name === "Contoso Retail")!;
    const earlier = { ...contoso, startDate: "2014-07", endDate: "2016-08" };
    profile.work = [earlier, ...profile.work!];
    const data = { basics: { ...profile.basics }, work: [...profile.work!].reverse() };
    const report = detectDrift(profile, [{ source: "site-data", surface: "site", data }]);
    expect(report.items.filter((i) => i.path.includes("/work/"))).toEqual([]);
  });

  it("still reports a company that is missing when another entry shares its name", () => {
    expect(resumeDrift("repeated-company.txt")).toEqual(["missing:/work/3", "extra:/work/3"]);
  });
});

describe("url matching", () => {
  it("does not accept a lookalike domain or a longer profile name as the profile's url", () => {
    expect(resumeDrift("lookalike-urls.txt").sort()).toEqual(["missing:/basics/profiles/1/url", "missing:/basics/url"]);
  });
});

describe("input size limits", () => {
  const sparse = (name: string): string => {
    const path = join(mkdtempSync(join(tmpdir(), "ck-big-")), name);
    writeFileSync(path, "");
    truncateSync(path, MAX_INPUT_BYTES + 1);
    return path;
  };

  it.each([[".txt"], [".md"], [".pdf"]])("refuses an oversize %s resume before reading it", async (ext) => {
    await expect(readResumeFile(sparse(`resume${ext}`))).rejects.toThrow(/limit/);
  });

  it("refuses an oversize --site-data json", () => {
    expect(() => readJsonFile(sparse("data.json"))).toThrow(/limit/);
  });

  it("refuses an oversize document for claim tracing", async () => {
    await expect(readDocumentText(sparse("letter.txt"))).rejects.toThrow(/limit/);
  });

  it("reads at most 50 pdf pages", async () => {
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    for (let n = 1; n <= MAX_PDF_PAGES + 1; n += 1) pdf.addPage().drawText(`Page marker ${n}`, { x: 50, y: 700, font, size: 12 });
    const doc = await extractPdfBuffer(Buffer.from(await pdf.save()));
    const text = JSON.stringify(doc);
    expect(text).toContain(`Page marker ${MAX_PDF_PAGES}`);
    expect(text).not.toContain(`Page marker ${MAX_PDF_PAGES + 1}`);
  });
});
