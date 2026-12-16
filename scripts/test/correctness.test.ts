import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { traceLetter } from "../src/lib/claim-trace-files";
import { htmlToBlocks } from "../src/lib/docx-text";
import { claimableText } from "../src/lib/letter";
import { mergeProfiles } from "../src/lib/merge";
import type { CareerProfile } from "../src/lib/profile";
import { applyTailoring, type TailoringInput } from "../src/lib/tailoring";
import { recoverPdfBullets } from "../src/lib/ats-text";
import { main as mergeMain } from "../src/merge-profile";
import common from "../../references/common-words.json";

const FIX = join(__dirname, "..", "..", "fixtures", "jane-doe");
const profile = JSON.parse(readFileSync(join(FIX, "profile.json"), "utf8")) as CareerProfile;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const tmp = () => mkdtempSync(join(tmpdir(), "ck-fix-"));

const BULLET = "/work/1/highlights/0"; // Built a checkout flow in Next.js and Node.js that lifted conversion 12% across 3 storefronts.
const rewrite = (text: string, pointer = BULLET): TailoringInput => ({ rewrites: [{ pointer, text }] });
const violationsOf = (input: TailoringInput) => {
  const result = applyTailoring(profile, input);
  if (result.ok) throw new Error("expected the guard to reject this tailoring");
  return result.violations;
};
const termsOf = (input: TailoringInput) => violationsOf(input).flatMap((v) => v.terms ?? []);

describe("common-words list", () => {
  it("is a lowercase, unique list of at least 1500 words with the function words", () => {
    expect(common.length).toBeGreaterThanOrEqual(1500);
    expect(new Set(common).size).toBe(common.length);
    expect(common.every((w) => w === w.toLowerCase())).toBe(true);
    expect(common).toEqual(expect.arrayContaining(["the", "and", "of", "with", "built", "led", "improved"]));
  });

  it("leaves out brand names", () => {
    for (const brand of ["google", "amazon", "microsoft", "apple", "oracle"]) expect(common).not.toContain(brand);
  });
});

describe("C1 tailoring guard name detection", () => {
  const tail = "the Next.js and Node.js checkout flow that lifted conversion 12% across 3 storefronts";

  it("flags a sentence-initial name", () => {
    expect(termsOf(rewrite(`Google praised ${tail}.`))).toContain("Google");
  });

  it("flags a name after a full stop", () => {
    expect(termsOf(rewrite("Built a checkout flow that lifted conversion 12%. Microsoft adopted it."))).toContain("Microsoft");
  });

  it("flags a lowercase brand as a new term", () => {
    const found = violationsOf(rewrite("Built a checkout flow for amazon that lifted conversion 12% across 3 storefronts."));
    expect(found.find((v) => v.terms?.includes("amazon"))?.rule).toBe("new-term");
  });

  it("flags a camel-case brand", () => {
    expect(termsOf(rewrite("Built an eBay checkout flow that lifted conversion 12% across 3 storefronts."))).toContain("eBay");
  });

  it("flags a name with a non-ASCII capital", () => {
    expect(termsOf(rewrite("Built a checkout flow for Ørsted that lifted conversion 12% across 3 storefronts."))).toContain("Ørsted");
  });

  it("still accepts rephrasing with common words and a sentence-initial verb", () => {
    const text = "Delivered a faster Next.js and Node.js checkout flow, lifting conversion 12% across 3 storefronts.";
    expect(applyTailoring(profile, rewrite(text)).ok).toBe(true);
  });
});

describe("C2 to C4 claim tracing", () => {
  const source = (text: string) => {
    const path = join(tmp(), "source.txt");
    writeFileSync(path, text);
    return path;
  };
  const trace = async (letter: string, sourceText: string, jd = "") => {
    const dir = tmp();
    const letterPath = join(dir, "letter.md");
    writeFileSync(letterPath, letter);
    const jdPath = join(dir, "jd.md");
    writeFileSync(jdPath, jd);
    return traceLetter(letterPath, { sources: [source(sourceText)], jd: jdPath });
  };

  it("C2 flags a sentence-initial single-word name", async () => {
    const report = await trace("Amazon promoted me twice.", "I built checkout flows.");
    expect(report.untraced.map((c) => c.text)).toContain("Amazon");
  });

  it("C2 does not flag a sentence-initial common word", async () => {
    const report = await trace("Building reliable checkout flows is my focus.", "I built checkout flows.");
    expect(report.claims.filter((c) => c.kind === "proper-noun")).toEqual([]);
  });

  it("C3 does not trace Intel to artificial intelligence", async () => {
    const report = await trace("At Intel I shipped drivers.", "I studied artificial intelligence.");
    expect(report.untraced.map((c) => c.text)).toContain("Intel");
  });

  it("C4 does not let a JD-traced name absorb a skill claim", async () => {
    const jd = "# Role\nWoodgrove Payments is hiring.";
    const report = await trace("I want to join Woodgrove Payments. I have Payments expertise.", "I built checkout flows.", jd);
    expect(report.untraced.map((c) => c.text)).toContain("Payments");
  });

  it("C4b does not flag a skill word inside a company name the JD names", async () => {
    const jd = "# Backend Engineer\nStonehill Payments is hiring.";
    const report = await trace("I want to join Stonehill Payments.", "I built checkout flows.", jd);
    expect(report.untraced.map((c) => c.text)).toEqual([]);
  });

  it("C4c still flags the same skill word used outside the company name", async () => {
    const jd = "# Backend Engineer\nStonehill Payments is hiring.";
    const report = await trace("I want to join Stonehill Payments. I built payments systems.", "I built checkout flows.", jd);
    expect(report.untraced.map((c) => c.text)).toEqual(["Payments"]);
  });
});

describe("C5 letter stripping", () => {
  it("keeps the line after a salutation", () => {
    const text = claimableText("Dear Hiring Manager,\nAt Globex I grew revenue 900% using Kubernetes.");
    expect(text).toContain("900%");
    expect(text).not.toContain("Dear");
  });

  it("drops the closing and a short name line after it, but scans a P.S.", () => {
    const text = claimableText("I did the work.\n\nSincerely,\nJane Doe\nP.S. I grew revenue 900% at Globex.");
    expect(text).not.toContain("Jane");
    expect(text).toContain("900%");
  });

  it("drops a name in the paragraph after the closing", () => {
    expect(claimableText("I did the work.\n\nSincerely,\n\nJane Doe")).not.toContain("Jane");
  });
});

describe("C6 summary facts", () => {
  it("rejects a number that only appears in the phone number", () => {
    const found = violationsOf({ summary: "Senior engineer who managed 555 engineers." });
    expect(found.some((v) => v.rule === "number" && v.terms?.includes("555"))).toBe(true);
  });

  it("rejects a number that only appears in the postal code", () => {
    expect(termsOf({ summary: "Senior engineer who shipped 00000 releases." })).toContain("00000");
  });

  it("still accepts numbers from the summary and highlights", () => {
    expect(applyTailoring(profile, { summary: "Senior engineer with 10+ years building fast web products; lifted conversion 12%." }).ok).toBe(true);
  });
});

describe("C7 nested lists", () => {
  it("makes nested items separate bullets with a level", () => {
    const blocks = htmlToBlocks("<ul><li>A<ul><li>B</li></ul></li></ul>");
    expect(blocks.map((b) => [b.text, b.isBullet, b.level])).toEqual([["A", true, 0], ["B", true, 1]]);
  });

  it("separates adjacent block tags with whitespace", () => {
    expect(htmlToBlocks("<p>One<br/>Two</p>")[0]!.text).toBe("One Two");
  });

  it("keeps links and headings", () => {
    const [h, p] = htmlToBlocks('<h1>Skills</h1><p><a href="https://example.com">site</a></p>');
    expect([h!.styledHeading, p!.links]).toEqual([true, [{ text: "site", href: "https://example.com" }]]);
  });
});

describe("C8 unkeyed arrays in merge", () => {
  const withExtra = (p: CareerProfile, extra: Record<string, unknown>) => ({ ...clone(p), ...extra }) as CareerProfile;

  it("adds new certificates, awards, publications, languages, interests and references", () => {
    const incoming = withExtra(profile, {
      certificates: [{ name: "Cert A", issuer: "Org" }],
      awards: [{ title: "Award A" }],
      publications: [{ name: "Pub A" }],
      languages: [{ language: "French", fluency: "Native" }],
      interests: [{ name: "Chess" }],
      references: [{ name: "Ref A" }],
    });
    const { merged, report } = mergeProfiles(profile, incoming);
    expect(merged.certificates).toHaveLength(1);
    expect(merged.awards).toHaveLength(1);
    expect(merged.languages).toHaveLength(1);
    expect(report.added.length).toBeGreaterThan(0);
  });

  it("does not duplicate an existing certificate and adds another from the same issuer", () => {
    const base = withExtra(profile, { certificates: [{ name: "Cert A", issuer: "Org" }] });
    const incoming = withExtra(profile, { certificates: [{ name: "Cert A", issuer: "Org" }, { name: "Cert B", issuer: "Org" }] });
    expect(mergeProfiles(base, incoming).merged.certificates).toHaveLength(2);
  });

  it("unions education courses as strings", () => {
    const base = clone(profile);
    base.education![0]!.courses = ["Algorithms"];
    const incoming = clone(profile);
    incoming.education![0]!.courses = ["Algorithms", "Databases"];
    expect(mergeProfiles(base, incoming).merged.education![0]!.courses).toEqual(["Algorithms", "Databases"]);
  });

  it("falls back to a deep-equal union for other object arrays and reports the additions", () => {
    const base = withExtra(profile, { volunteer: [{ organization: "Org", position: "Helper", x: 1 }] });
    const incoming = withExtra(profile, { volunteer: [{ organization: "Org", position: "Helper", x: 1 }, { organization: "Other", position: "Lead" }] });
    const { merged, report } = mergeProfiles(base, incoming);
    expect((merged as unknown as { volunteer: unknown[] }).volunteer).toHaveLength(2);
    expect(report.added.map((a) => a.pointer)).toContain("/volunteer/1");
  });
});

describe("C9 work identity", () => {
  const roleBase = () => {
    const base = clone(profile);
    base.work = [{ name: "Contoso Retail", position: "Engineer", startDate: "2019-06", highlights: ["Built A."] }];
    base["x-careerkit"] = { version: "1", sources: { "/work/0": { source: "resume", ref: "r#1" }, "/basics/summary": { source: "resume", ref: "r#0" }, "/education": { source: "resume", ref: "r#e" }, "/skills": { source: "resume", ref: "r#s" }, "/projects": { source: "resume", ref: "r#p" } } };
    return base;
  };

  it("matches the same role when the start date has a different precision", () => {
    const incoming = roleBase();
    incoming.work![0]!.startDate = "2019-06-15";
    const { merged, report } = mergeProfiles(roleBase(), incoming);
    expect(merged.work).toHaveLength(1);
    expect(report.added.filter((a) => a.pointer.startsWith("/work"))).toEqual([]);
  });

  it("treats a different position as a conflict on the same role", () => {
    const incoming = roleBase();
    incoming.work![0]!.position = "Senior Engineer";
    const { merged, report } = mergeProfiles(roleBase(), incoming);
    expect(merged.work).toHaveLength(1);
    expect(report.conflicts.map((c) => c.pointer)).toContain("/work/0/position");
  });

  it("merges several incoming entries that match one base role without dropping highlights", () => {
    const incoming = roleBase();
    incoming.work = [
      { name: "Contoso Retail", position: "Engineer", startDate: "2019-06", highlights: ["Built B."] },
      { name: "Contoso Retail", position: "Engineer", startDate: "2019-06", highlights: ["Built C."] },
    ];
    const { merged } = mergeProfiles(roleBase(), incoming);
    expect(merged.work).toHaveLength(1);
    expect(merged.work![0]!.highlights).toEqual(["Built A.", "Built B.", "Built C."]);
  });
});

describe("C10 minor fixes", () => {
  it("merge-profile accepts flags before the positional files", () => {
    const dir = tmp();
    const out = join(dir, "merged.json");
    const base = join(FIX, "profile.json");
    const code = mergeMain(["--apply", base, base, "--out", out]);
    expect(code).toBe(0);
  });

  it("does not read a user-count range as a date range when recovering PDF bullets", () => {
    const para = (text: string, isBullet = false) => ({ text, isBullet, links: [] });
    const resume = { preamble: [], sections: [{ heading: "Experience", paragraphs: [para("Acme Corp, Engineer"), para("Supported 1000-2000 users daily"), para("Fixed the billing queue")] }] };
    const out = recoverPdfBullets(resume).sections[0]!.paragraphs;
    expect(out.map((p) => p.isBullet)).toEqual([false, false, false]);
  });
});
