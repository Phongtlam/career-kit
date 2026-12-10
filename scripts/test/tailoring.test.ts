import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { main as tailorMain } from "../src/apply-tailoring";
import { execute } from "../src/lib/cli";
import { buildResume } from "../src/build-resume";
import type { CareerProfile } from "../src/lib/profile";
import { validateProfile } from "../src/lib/profile";
import { applyTailoring, type TailoringInput } from "../src/lib/tailoring";

const ROOT = join(__dirname, "..", "..");
const PROFILE_PATH = join(ROOT, "fixtures", "jane-doe", "profile.json");
const profile = JSON.parse(readFileSync(PROFILE_PATH, "utf8")) as CareerProfile;
const tmp = () => mkdtempSync(join(tmpdir(), "ck-tailor-"));

const BULLET = "/work/1/highlights/0"; // Built a checkout flow in Next.js and Node.js that lifted conversion 12% across 3 storefronts.
const rewrite = (text: string, pointer = BULLET): TailoringInput => ({ rewrites: [{ pointer, text }] });
const violationsOf = (input: TailoringInput) => {
  const result = applyTailoring(profile, input);
  if (result.ok) throw new Error("expected the guard to reject this tailoring");
  return result.violations;
};

describe("variant parts", () => {
  it("accepts reorder and hide only", () => {
    const result = applyTailoring(profile, { variant: { workOrder: [1, 0], highlightOrder: { "0": [3, 0] }, skillsOrder: [1], hide: ["/work/3"] } });
    expect(result.ok).toBe(true);
  });

  it("rejects a variant that references something that does not exist", () => {
    expect(violationsOf({ variant: { workOrder: [9] } })[0]).toMatchObject({ rule: "variant" });
  });

  it("rejects unknown top-level keys", () => {
    expect(violationsOf({ extra: 1 } as unknown as TailoringInput)[0]).toMatchObject({ rule: "shape" });
  });
});

describe("rewrites that stay within the facts", () => {
  it("accepts rephrasing that keeps the numbers, names and skills", () => {
    const text = "Built a Next.js and Node.js checkout flow across 3 storefronts that lifted conversion 12%.";
    const result = applyTailoring(profile, rewrite(text));
    expect(result).toMatchObject({ ok: true });
    if (result.ok) expect(result.profile.work![1]!.highlights![0]).toBe(text);
  });

  it("keeps sources and suffixes the ref of a rewritten fact with +tailored", () => {
    const result = applyTailoring(profile, rewrite("Lifted conversion 12% across 3 storefronts by building a Next.js and Node.js checkout flow."));
    if (!result.ok) throw new Error("rejected");
    const sources = result.profile["x-careerkit"]!.sources!;
    expect(sources[BULLET]).toEqual({ source: "resume", ref: "sample-resume.docx#experience-2-bullet-1+tailored" });
    expect(sources["/work/1/highlights/1"]).toEqual(profile["x-careerkit"]!.sources!["/work/1/highlights/1"]);
    expect(validateProfile(result.profile).ok).toBe(true);
  });

  it("copies the covering source when the fact is covered by a parent pointer", () => {
    const withParent = structuredClone(profile);
    const sources = withParent["x-careerkit"]!.sources!;
    delete sources[BULLET];
    sources["/work/1"] = { source: "resume", ref: "r#role" };
    const result = applyTailoring(withParent, rewrite("Lifted conversion 12% across 3 storefronts with a Next.js and Node.js checkout flow."));
    if (!result.ok) throw new Error("rejected");
    expect(result.profile["x-careerkit"]!.sources![BULLET]!.ref).toBe("r#role+tailored");
  });

  it("does not mutate the input profile", () => {
    const before = JSON.stringify(profile);
    applyTailoring(profile, rewrite("Lifted conversion 12% across 3 storefronts with a Next.js and Node.js checkout flow."));
    expect(JSON.stringify(profile)).toBe(before);
  });

  it("reports the before and after text of each change", () => {
    const text = "Lifted conversion 12% across 3 storefronts with a Next.js and Node.js checkout flow.";
    const result = applyTailoring(profile, rewrite(text));
    if (!result.ok) throw new Error("rejected");
    expect(result.changes).toEqual([{ pointer: BULLET, before: profile.work![1]!.highlights![0], after: text }]);
  });
});

describe("rewrites that add claims are rejected", () => {
  it("rejects a skill that is not anywhere in the profile (Kubernetes)", () => {
    const [v] = violationsOf(rewrite("Built a Next.js checkout flow on Kubernetes that lifted conversion 12% across 3 storefronts."));
    expect(v).toMatchObject({ pointer: BULLET, rule: "skill" });
    expect(v!.terms).toContain("Kubernetes");
  });

  it("allows a skill that exists elsewhere in the profile", () => {
    expect(applyTailoring(profile, rewrite("Built a GraphQL, Next.js and Node.js checkout flow that lifted conversion 12% across 3 storefronts.")).ok).toBe(true);
  });

  it("rejects a new percentage (40%)", () => {
    const [v] = violationsOf(rewrite("Built a Next.js and Node.js checkout flow that lifted conversion 40% across 3 storefronts."));
    expect(v).toMatchObject({ rule: "number" });
    expect(v!.terms).toContain("40%");
  });

  it("rejects a new money amount", () => {
    expect(violationsOf(rewrite("Built a Next.js and Node.js checkout flow worth $2M that lifted conversion 12% across 3 storefronts."))[0]).toMatchObject({ rule: "number" });
  });

  it("rejects a spelled-out number that is new", () => {
    expect(violationsOf(rewrite("Built a Next.js and Node.js checkout flow that lifted conversion twelve percent across forty storefronts."))[0]).toMatchObject({ rule: "number" });
  });

  it("rejects a new employer name", () => {
    const [v] = violationsOf(rewrite("Built a Next.js and Node.js checkout flow at Acme Corp that lifted conversion 12% across 3 storefronts."));
    expect(v).toMatchObject({ rule: "proper-noun" });
    expect(v!.terms).toEqual(expect.arrayContaining(["Acme", "Corp"]));
  });

  it("lists every violation, one per rule", () => {
    const violations = violationsOf(rewrite("Built a Kubernetes checkout flow at Acme that lifted conversion 40% across 3 storefronts."));
    expect(violations.map((v) => v.rule).sort()).toEqual(["number", "proper-noun", "skill"]);
  });
});

describe("rewrite pointers", () => {
  it.each(["/work/9/highlights/0", "/work/0/position", "/basics/name", "/skills/0/keywords/0", "/work/0/highlights/9"])("rejects %s", (pointer) => {
    expect(violationsOf(rewrite("Led the work.", pointer))[0]).toMatchObject({ rule: "pointer" });
  });

  it("allows a project highlight", () => {
    expect(applyTailoring(profile, rewrite("Reached 1,200 GitHub stars within a year of launch.", "/projects/0/highlights/0")).ok).toBe(true);
  });

  it("rejects the same pointer twice", () => {
    const text = "Lifted conversion 12% across 3 storefronts with a Next.js and Node.js checkout flow.";
    expect(violationsOf({ rewrites: [{ pointer: BULLET, text }, { pointer: BULLET, text }] })[0]).toMatchObject({ rule: "pointer" });
  });
});

describe("summary", () => {
  it("accepts a summary built from words and facts already in the profile", () => {
    const summary = "Senior engineer with 10+ years building accessible web products in React and TypeScript, who mentors teams.";
    const result = applyTailoring(profile, { summary });
    if (!result.ok) throw new Error(JSON.stringify(result.violations));
    expect(result.profile.basics.summary).toBe(summary);
    expect(result.profile["x-careerkit"]!.sources!["/basics/summary"]!.ref).toBe("sample-resume.docx#summary+tailored");
  });

  it("rejects a summary that mentions a skill not in the profile", () => {
    const [v] = violationsOf({ summary: "Senior engineer who ships React, TypeScript and Kubernetes platforms." });
    expect(v).toMatchObject({ pointer: "/basics/summary", rule: "skill" });
    expect(v!.terms).toContain("Kubernetes");
  });

  it("rejects a summary with a number that appears nowhere in the profile", () => {
    expect(violationsOf({ summary: "Senior engineer with 25 years of experience." })[0]).toMatchObject({ rule: "number" });
  });

  it("rejects a summary naming an employer that is not in the profile", () => {
    expect(violationsOf({ summary: "Senior engineer, formerly at Globex Corporation." })[0]).toMatchObject({ rule: "proper-noun" });
  });

  it("rejects giving the summary twice", () => {
    expect(violationsOf({ summary: "Senior engineer.", rewrites: [{ pointer: "/basics/summary", text: "Senior engineer." }] })[0]).toMatchObject({ rule: "pointer" });
  });

  it("rejects a summary when the profile has none", () => {
    const bare = structuredClone(profile);
    delete bare.basics.summary;
    delete bare["x-careerkit"]!.sources!["/basics/summary"];
    const result = applyTailoring(bare, { summary: "Senior engineer." });
    expect(result.ok).toBe(false);
  });
});

describe("apply-tailoring CLI", () => {
  const run = async (args: string[]) => {
    const out: string[] = [];
    const log = console.log;
    const err = console.error;
    console.log = (m: string) => out.push(m);
    console.error = () => {};
    try {
      return { code: await execute(() => tailorMain(args)), out: out.join("\n") };
    } finally {
      console.log = log;
      console.error = err;
    }
  };
  const tailoringFile = (input: unknown) => {
    const path = join(tmp(), "tailoring.json");
    writeFileSync(path, JSON.stringify(input));
    return path;
  };

  it("writes tailored profile and variant files that build-resume accepts", async () => {
    const dir = tmp();
    const file = tailoringFile({ variant: { workOrder: [1, 0] }, ...rewrite("Lifted conversion 12% across 3 storefronts with a Next.js and Node.js checkout flow.") });
    const { code, out } = await run([PROFILE_PATH, file, "--out", dir, "--slug", "woodgrove"]);
    expect(code).toBe(0);
    const result = JSON.parse(out) as { profile: string; variant: string };
    expect(result.profile).toBe(join(dir, "tailored-woodgrove.json"));
    const built = await buildResume({ profilePath: result.profile, variantPath: result.variant, outDir: dir, date: "2000-01-01" });
    expect(readFileSync(built.txt, "utf8")).toContain("Lifted conversion 12%");
  });

  it("exits 1 and prints the violations when the guard rejects", async () => {
    const dir = tmp();
    const { code, out } = await run([PROFILE_PATH, tailoringFile(rewrite("Deployed on Kubernetes.")), "--out", dir]);
    expect(code).toBe(1);
    expect(JSON.parse(out)).toMatchObject({ ok: false, violations: [{ rule: "skill" }] });
  });

  it("exits 2 on a usage error", async () => {
    expect((await run([])).code).toBe(2);
  });
});
