import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildResume, type BuildResult } from "../src/build-resume";
import { execute } from "../src/lib/cli";
import { companyKey, normalizeDate, sameDate } from "../src/lib/drift-norm";
import type { DriftReport } from "../src/lib/drift-compare";
import type { CareerProfile } from "../src/lib/profile";
import { buildSiteFiles } from "../src/profile-to-site";
import { main } from "../src/drift";
import { serve, type Served } from "./seo-fixtures";

const ROOT = join(__dirname, "..", "..");
const JANE = join(ROOT, "fixtures", "jane-doe", "profile.json");
const PLUS_ONE = join(ROOT, "fixtures", "jane-doe", "profile-plus-one-role.json");
const DATE = "2000-01-01";
const SITE_URL = "https://janedoe.example.com";

const tmp = () => mkdtempSync(join(tmpdir(), "ck-drift-"));
const jane = (): CareerProfile => JSON.parse(readFileSync(JANE, "utf8")) as CareerProfile;
const writeJson = (value: unknown, dir = tmp(), name = "data.json"): string => {
  const path = join(dir, name);
  writeFileSync(path, JSON.stringify(value, null, 2));
  return path;
};
const siteData = (profile = jane()) => JSON.parse(buildSiteFiles(profile, { url: SITE_URL }).files["data/profile.public.json"]!) as Record<string, any>;
const resumeJson = (profile = jane()) => JSON.parse(buildSiteFiles(profile, { url: SITE_URL }).files["data/resume.public.json"]!) as Record<string, any>;

async function run(argv: string[]): Promise<{ code: number; report?: DriftReport; stderr: string }> {
  const err = vi.spyOn(console, "error").mockImplementation(() => {});
  const out = vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    const code = await execute(() => main(argv));
    const printed = out.mock.calls.map((c) => String(c[0])).join("\n");
    return { code, report: printed ? (JSON.parse(printed) as DriftReport) : undefined, stderr: err.mock.calls.map((c) => String(c[0])).join("\n") };
  } finally {
    err.mockRestore();
    out.mockRestore();
  }
}
const driftOf = async (...argv: string[]) => (await run(["--profile", JANE, ...argv])).report!;
const kinds = (report: DriftReport) => report.items.map((i) => `${i.source}:${i.kind}:${i.path}`);

let plusOne: BuildResult;
let own: BuildResult;
beforeAll(async () => {
  plusOne = await buildResume({ profilePath: PLUS_ONE, preset: "classic", date: DATE, outDir: tmp() });
  own = await buildResume({ profilePath: JANE, preset: "classic", date: DATE, outDir: tmp() });
});

describe("normalisation", () => {
  it("strips company suffixes, case and punctuation", () => {
    expect(companyKey("Northwind Logistics, Inc.")).toBe(companyKey("NORTHWIND LOGISTICS"));
    expect(companyKey("Contoso Retail LLC")).toBe(companyKey("contoso  retail"));
  });
  it.each([
    ["Jan 2020", "2020-01"],
    ["January 2020", "2020-01"],
    ["2020-01-15", "2020-01"],
    ["01/2020", "2020-01"],
    ["2020", "2020"],
    ["Present", "open"],
  ])("reads %s as %s", (raw, expected) => {
    expect(normalizeDate(raw)).toBe(expected);
  });
  it("treats a year as equal to any month of that year", () => {
    expect(sameDate("2020", "2020-06")).toBe(true);
    expect(sameDate("2020-05", "2020-06")).toBe(false);
  });
});

describe("a resume with one more role than the profile", () => {
  it.each([["docx"], ["txt"], ["md"]] as const)("reports exactly one extra work entry in the %s", async (format) => {
    const report = await driftOf("--resume", plusOne[format]);
    expect(report.items).toHaveLength(1);
    expect(report.items[0]).toMatchObject({ source: "resume", kind: "extra", path: "/work/0", profileValue: null });
    expect(JSON.stringify(report.items[0]!.sourceValue)).toContain("Adventure Works Cloud");
    expect(JSON.stringify(report.items[0]!.sourceValue)).toContain("Principal Engineer");
  });

  it("exits 1 with the report on stdout", async () => {
    const { code, report } = await run(["--profile", JANE, "--resume", plusOne.txt]);
    expect(code).toBe(1);
    expect(report?.ok).toBe(false);
  });

  it("reports the role as missing when the profile has it and the resume does not", async () => {
    const { report } = await run(["--profile", PLUS_ONE, "--resume", own.docx]);
    expect(kinds(report!)).toEqual(["resume:missing:/work/0"]);
  });
});

describe("a resume built from the same profile", () => {
  it.each([["docx"], ["txt"], ["md"]] as const)("has no drift in the %s", async (format) => {
    const { code, report } = await run(["--profile", JANE, "--resume", own[format]]);
    expect(report?.items).toEqual([]);
    expect(code).toBe(0);
  });

  it("has no drift in the committed sample resume", async () => {
    expect((await driftOf("--resume", join(ROOT, "fixtures", "jane-doe", "sample-resume.docx"))).items).toEqual([]);
  });

  it("does not call it drift when the resume omits the optional Projects section", async () => {
    expect((await driftOf("--resume", own.txt)).items.filter((i) => i.path.startsWith("/projects"))).toEqual([]);
  });

  it("reports a changed phone and a leaked-then-edited email as different", async () => {
    const edited = readFileSync(own.txt, "utf8").replace("jane@example.com", "other@example.com").replace("(555) 010-0199", "(555) 010-0100");
    const path = join(tmp(), "edited.txt");
    writeFileSync(path, edited);
    expect(kinds(await driftOf("--resume", path))).toEqual(["resume:different:/basics/email", "resume:different:/basics/phone"]);
  });

  it("reports a changed summary and label", async () => {
    const edited = readFileSync(own.txt, "utf8").replace("Senior Front-End and Full-Stack Engineer", "Engineering Manager").replace("Senior engineer with 10+", "Senior engineer with 12+");
    const path = join(tmp(), "edited.txt");
    writeFileSync(path, edited);
    expect(kinds(await driftOf("--resume", path))).toEqual(["resume:different:/basics/label", "resume:different:/basics/summary"]);
  });
});

describe("date, case and punctuation tolerance", () => {
  const edit = (change: (text: string) => string) => {
    const path = join(tmp(), "resume.txt");
    writeFileSync(path, change(readFileSync(own.txt, "utf8")));
    return path;
  };

  it("accepts other date formats", async () => {
    const path = edit((t) => t.replace("Mar 2022 – Present", "03/2022 - present").replace("Jun 2019 – Feb 2022", "June 2019 to 2022-02"));
    expect((await driftOf("--resume", path)).items).toEqual([]);
  });

  it("accepts another case, spacing, company suffix and punctuation", async () => {
    const path = edit((t) => t.replace("Northwind Logistics · Staff Frontend Engineer", "NORTHWIND   LOGISTICS, Inc. · staff front-end engineer"));
    expect((await driftOf("--resume", path)).items).toEqual([]);
  });

  it("accepts structured data with another casing, suffix and a full date", async () => {
    const data = siteData();
    data.work[0].name = "NORTHWIND LOGISTICS, INC.";
    data.work[0].startDate = "2022-03-15";
    data.work[0].position = "staff frontend engineer";
    expect((await driftOf("--site-data", writeJson(data))).items).toEqual([]);
  });
});

describe("site data", () => {
  it("has zero drift against profile.public.json generated from the same profile", async () => {
    const { code, report } = await run(["--profile", JANE, "--site-data", writeJson(siteData())]);
    expect(report?.items).toEqual([]);
    expect(code).toBe(0);
  });

  it("does not report the phone or address the site hides", async () => {
    expect(JSON.stringify(siteData())).not.toContain("0199");
    expect((await driftOf("--site-data", writeJson(siteData()))).items.filter((i) => /phone|address|postalCode/.test(i.path))).toEqual([]);
  });

  it("reports a phone that appears where the profile hides it as extra", async () => {
    const data = siteData();
    data.basics.phone = "(555) 010-0199";
    expect(kinds(await driftOf("--site-data", writeJson(data)))).toEqual(["site-data:extra:/basics/phone"]);
  });

  it("does require the phone when the profile shows it on the site", async () => {
    const profile = jane();
    profile["x-careerkit"]!.privacy!.phone!.site = true;
    const withPhone = (await run(["--profile", writeJson(profile, tmp(), "profile.json"), "--site-data", writeJson(siteData(profile))])).report!;
    expect(withPhone.items).toEqual([]);
    const withoutPhone = (await run(["--profile", writeJson(profile, tmp(), "profile.json"), "--site-data", writeJson(siteData())])).report!;
    expect(kinds(withoutPhone)).toEqual(["site-data:missing:/basics/phone"]);
  });

  it("reports a changed title as different with both values", async () => {
    const data = siteData();
    data.work[1].position = "Principal Engineer";
    const report = await driftOf("--site-data", writeJson(data));
    expect(report.items).toEqual([
      { source: "site-data", kind: "different", path: "/work/1/position", profileValue: "Senior Full-Stack Engineer", sourceValue: "Principal Engineer" },
    ]);
  });

  it("reports changed dates as different", async () => {
    const data = siteData();
    data.work[2].endDate = "2019-08";
    expect(kinds(await driftOf("--site-data", writeJson(data)))).toEqual(["site-data:different:/work/2/endDate"]);
  });

  it("reports a removed role as missing and an added one as extra, in a stable order", async () => {
    const data = siteData();
    const removed = data.work.splice(3, 1)[0];
    data.work.push({ name: "Initech", position: "Consultant", startDate: "2012-01" });
    data.education = [];
    data.skills[0].keywords.push("Rust");
    data.skills[1].keywords.shift();
    data.projects.pop();
    const first = await driftOf("--site-data", writeJson(data));
    expect(removed.name).toBe("Tailspin Analytics");
    expect(kinds(first)).toEqual([
      "site-data:missing:/work/3",
      "site-data:extra:/work/3",
      "site-data:missing:/education/0",
      "site-data:extra:/skills/0/keywords/6",
      "site-data:missing:/skills/1/keywords/0",
      "site-data:missing:/projects/1",
    ]);
    expect(await driftOf("--site-data", writeJson(data))).toEqual(first);
  });

  it("reports a changed summary and label on the site", async () => {
    const data = siteData();
    data.basics.summary = "A different summary.";
    data.basics.label = "Designer";
    expect(kinds(await driftOf("--site-data", writeJson(data)))).toEqual(["site-data:different:/basics/label", "site-data:different:/basics/summary"]);
  });
});

describe("--site-url", () => {
  let running: Served | undefined;
  afterEach(async () => {
    await running?.close();
    running = undefined;
  });
  const serveJson = async (body: string, extra: Record<string, unknown> = {}) => {
    running = await serve({ "/resume.json": { type: "application/json", body, ...extra } });
    return running.origin;
  };

  it("has zero drift against /resume.json generated from the same profile", async () => {
    const origin = await serveJson(JSON.stringify(resumeJson()));
    const { code, report } = await run(["--profile", JANE, "--site-url", origin]);
    expect(report?.items).toEqual([]);
    expect(code).toBe(0);
    expect(running!.requests).toEqual(["/resume.json"]);
  });

  it("reports an extra role served live", async () => {
    const live = resumeJson(JSON.parse(readFileSync(PLUS_ONE, "utf8")) as CareerProfile);
    const origin = await serveJson(JSON.stringify(live));
    const { code, report } = await run(["--profile", JANE, "--site-url", origin]);
    expect(code).toBe(1);
    expect(kinds(report!)).toEqual(["site-url:extra:/work/0"]);
  });

  it("combines every source, grouped by source in a fixed order", async () => {
    const origin = await serveJson(JSON.stringify(resumeJson(JSON.parse(readFileSync(PLUS_ONE, "utf8")) as CareerProfile)));
    const report = await driftOf("--site-url", origin, "--resume", plusOne.txt);
    expect(kinds(report)).toEqual(["resume:extra:/work/0", "site-url:extra:/work/0"]);
  });

  it("exits 3 when /resume.json is missing", async () => {
    running = await serve({});
    const { code, stderr } = await run(["--profile", JANE, "--site-url", running.origin]);
    expect(code).toBe(3);
    expect(stderr).toMatch(/404/);
  });

  it("exits 3 when the body is not JSON", async () => {
    const origin = await serveJson("<html>nope</html>");
    expect((await run(["--profile", JANE, "--site-url", origin])).code).toBe(3);
  });

  it("exits 3 when the response exceeds the byte limit", async () => {
    const origin = await serveJson(JSON.stringify(resumeJson()));
    const { code, stderr } = await run(["--profile", JANE, "--site-url", origin, "--max-bytes", "200"]);
    expect(code).toBe(3);
    expect(stderr).toMatch(/byte limit/);
  });

  it("does not follow a redirect to another origin", async () => {
    const origin = await serveJson("", { status: 302, headers: { location: "http://example.invalid/resume.json" } });
    const { code, stderr } = await run(["--profile", JANE, "--site-url", origin]);
    expect(code).toBe(3);
    expect(stderr).toMatch(/another origin/);
  });

  it.each([["ftp://example.com"], ["file:///etc/passwd"], ["not a url"]])("rejects %s with a usage error", async (url) => {
    expect((await run(["--profile", JANE, "--site-url", url])).code).toBe(2);
  });

  it("rejects a non-positive --timeout-ms", async () => {
    expect((await run(["--profile", JANE, "--site-url", "http://127.0.0.1:1", "--timeout-ms", "0"])).code).toBe(2);
  });
});

describe("command line", () => {
  it("exits 2 without --profile", async () => {
    expect((await run(["--resume", own.txt])).code).toBe(2);
  });
  it("exits 2 without any source to compare", async () => {
    expect((await run(["--profile", JANE])).code).toBe(2);
  });
  it("exits 2 for an unsupported resume format", async () => {
    expect((await run(["--profile", JANE, "--resume", writeJson({}, tmp(), "resume.json")])).code).toBe(2);
  });
  it("exits 3 for an unreadable profile", async () => {
    expect((await run(["--profile", join(tmp(), "none.json"), "--resume", own.txt])).code).toBe(3);
  });
  it("exits 3 for an unreadable resume", async () => {
    expect((await run(["--profile", JANE, "--resume", join(tmp(), "none.docx")])).code).toBe(3);
  });
  it("exits 3 for site data that is not JSON Resume shaped", async () => {
    expect((await run(["--profile", JANE, "--site-data", writeJson([1, 2])])).code).toBe(3);
  });
});
