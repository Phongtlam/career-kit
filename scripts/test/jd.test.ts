import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { main as jdMain } from "../src/jd-keywords";
import { execute } from "../src/lib/cli";
import { compareJd, extractJdTerms } from "../src/lib/jd";
import { findTerms } from "../src/lib/terms";
import type { CareerProfile } from "../src/lib/profile";

const ROOT = join(__dirname, "..", "..");
const jd = readFileSync(join(ROOT, "fixtures", "jane-doe", "sample-jd.md"), "utf8");
const profile = JSON.parse(readFileSync(join(ROOT, "fixtures", "jane-doe", "profile.json"), "utf8")) as CareerProfile;

describe("dictionary matching", () => {
  it("resolves aliases to the canonical term, case-insensitively", () => {
    expect(findTerms("we use TS and k8s with REACT.JS")).toEqual(expect.arrayContaining(["TypeScript", "Kubernetes", "React"]));
  });

  it("matches C++ and C# without matching the letter C inside words", () => {
    const found = findTerms("Strong C++ and C# skills; clear communication");
    expect(found).toEqual(expect.arrayContaining(["C++", "C#"]));
    expect(found).not.toContain("C");
  });

  it("does not match common words that are also skills (go, lead, swift)", () => {
    expect(findTerms("go ahead and lead the swift response")).toEqual([]);
    expect(findTerms("Experience with Go and Swift")).toEqual(expect.arrayContaining(["Go", "Swift"]));
  });

  it("does not match a term inside a longer word", () => {
    expect(findTerms("excellent writing")).not.toContain("Excel");
    expect(findTerms("JavaScript")).not.toContain("Java");
  });
});

describe("JD term extraction", () => {
  it("finds dictionary terms in the sample JD", () => {
    expect(extractJdTerms(jd)).toEqual(expect.arrayContaining(["React", "TypeScript", "Next.js", "GraphQL", "Kubernetes", "Kotlin", "Jest", "Playwright"]));
  });

  it("adds capitalized multiword phrases from bullets but not sentence-initial words", () => {
    const text = "## Requirements\n\n- Experience with Event Ledger Systems and Stripe.\n- Design and build things.\n";
    const terms = extractJdTerms(text);
    expect(terms).toContain("Event Ledger Systems");
    expect(terms).not.toContain("Experience with Event");
  });
});

describe("compareJd on Jane Doe", () => {
  const report = compareJd(jd, profile);

  it("covers React and TypeScript", () => {
    expect(report.covered).toEqual(expect.arrayContaining(["React", "TypeScript"]));
  });

  it("puts Kotlin and Kubernetes in missingNotInProfile", () => {
    expect(report.missingNotInProfile).toEqual(expect.arrayContaining(["Kotlin", "Kubernetes"]));
  });

  it("keeps the three lists disjoint", () => {
    const all = [...report.covered, ...report.missingButInProfile, ...report.missingNotInProfile];
    expect(new Set(all).size).toBe(all.length);
  });

  it("reports a term used in highlights but absent from skill keywords as missingButInProfile", () => {
    const trimmed: CareerProfile = {
      ...profile,
      skills: profile.skills!.map((g) => ({ ...g, keywords: g.keywords!.filter((k) => k !== "GraphQL") })),
    };
    const r = compareJd(jd, trimmed);
    expect(r.missingButInProfile).toContain("GraphQL");
    expect(r.covered).not.toContain("GraphQL");
  });

  it("matches the profile alias-aware (Core Web Vitals is covered by Performance Optimization)", () => {
    expect(report.covered).toContain("Web Performance");
  });
});

describe("jd-keywords CLI", () => {
  it("prints the report and exits 2 without both inputs", async () => {
    const err = console.error;
    console.error = () => {};
    try {
      expect(await execute(() => jdMain([]))).toBe(2);
      expect(await execute(() => jdMain(["jd.md"]))).toBe(2);
    } finally {
      console.error = err;
    }
  });

  it("prints JSON for a jd file and profile", async () => {
    const logs: string[] = [];
    const original = console.log;
    console.log = (m: string) => logs.push(m);
    try {
      expect(await jdMain([join(ROOT, "fixtures", "jane-doe", "sample-jd.md"), "--profile", join(ROOT, "fixtures", "jane-doe", "profile.json")])).toBe(0);
    } finally {
      console.log = original;
    }
    expect(Object.keys(JSON.parse(logs.join("\n")))).toEqual(["covered", "missingButInProfile", "missingNotInProfile"]);
  });

  it("exits 3 when the JD file is missing", async () => {
    const err = console.error;
    console.error = () => {};
    try {
      const dir = mkdtempSync(join(tmpdir(), "ck-jd-"));
      writeFileSync(join(dir, "p.json"), "{}");
      expect(await execute(() => jdMain([join(dir, "nope.md"), "--profile", join(dir, "p.json")]))).toBe(3);
    } finally {
      console.error = err;
    }
  });
});
