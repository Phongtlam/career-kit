import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { execute } from "../src/lib/cli";
import { mergeProfiles } from "../src/lib/merge";
import { validateProfile, type CareerProfile } from "../src/lib/profile";
import { main } from "../src/merge-profile";

const FIXTURES = join(__dirname, "..", "..", "fixtures", "jane-doe");
const read = (name: string) => JSON.parse(readFileSync(join(FIXTURES, name), "utf8")) as CareerProfile;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe("merging profile-plus-one-role into profile", () => {
  const base = read("profile.json");
  const incoming = read("profile-plus-one-role.json");
  const { merged, report } = mergeProfiles(base, incoming);

  it("reports exactly one added item: the new role, at the top", () => {
    expect(report.added).toHaveLength(1);
    expect(report.added[0]!.pointer).toBe("/work/0");
    expect((report.added[0]!.value as { name: string }).name).toBe("Adventure Works Cloud");
  });

  it("reports no changes or conflicts", () => {
    expect(report.changed).toEqual([]);
    expect(report.conflicts).toEqual([]);
  });

  it("produces exactly the incoming profile, sources included", () => {
    expect(merged).toEqual(incoming);
  });

  it("produces a profile that validates", () => {
    expect(validateProfile(merged).errors).toEqual([]);
  });

  it("keeps every base highlight string unchanged", () => {
    const mergedHighlights = merged.work!.flatMap((w) => w.highlights ?? []);
    for (const h of base.work!.flatMap((w) => w.highlights ?? [])) expect(mergedHighlights).toContain(h);
  });

  it("does not modify its inputs", () => {
    expect(base).toEqual(read("profile.json"));
  });
});

describe("merging identical profiles", () => {
  it("adds and changes nothing", () => {
    const base = read("profile.json");
    const { merged, report } = mergeProfiles(base, clone(base));
    expect(merged).toEqual(base);
    expect([report.added, report.changed, report.conflicts]).toEqual([[], [], []]);
    expect(report.unchanged).toBeGreaterThan(0);
  });
});

describe("a changed endDate on a matched role", () => {
  const base = read("profile.json");
  const incoming = clone(base);
  incoming.work![1]!.endDate = "2022-03";

  it("is a conflict and keeps the base value without approval", () => {
    const { merged, report } = mergeProfiles(base, incoming);
    expect(report.conflicts).toEqual([{ pointer: "/work/1/endDate", base: "2022-02", incoming: "2022-03" }]);
    expect(merged.work![1]!.endDate).toBe("2022-02");
  });

  it("switches to the incoming value when approved", () => {
    const { merged, report } = mergeProfiles(base, incoming, { "/work/1/endDate": "incoming" });
    expect(merged.work![1]!.endDate).toBe("2022-03");
    expect(report.conflicts).toEqual([]);
    expect(report.resolved).toEqual([{ pointer: "/work/1/endDate", choice: "incoming" }]);
  });

  it("keeps base when approved as base", () => {
    const { merged } = mergeProfiles(base, incoming, { "/work/1/endDate": "base" });
    expect(merged.work![1]!.endDate).toBe("2022-02");
  });

  it("lists approvals that match no change", () => {
    const { report } = mergeProfiles(base, incoming, { "/work/9/endDate": "incoming" });
    expect(report.unmatchedApprovals).toEqual(["/work/9/endDate"]);
  });
});

describe("approved conflict combined with a new role (indexes shift)", () => {
  it("applies the approval by base pointer and re-keys sources so the result validates", () => {
    const base = read("profile.json");
    const incoming = read("profile-plus-one-role.json");
    incoming.work![2]!.endDate = "2022-03"; // Contoso Retail, base index 1
    const { merged } = mergeProfiles(base, incoming, { "/work/1/endDate": "incoming" });
    expect(merged.work![2]!.endDate).toBe("2022-03");
    expect(validateProfile(merged).errors).toEqual([]);
  });
});

describe("additions to matched entries", () => {
  const base = read("profile.json");
  const incoming = clone(base);
  incoming.work![0]!.highlights!.push("Reduced onboarding time for new engineers from 2 weeks to 3 days.");
  incoming.skills![0]!.keywords!.push("Rust", "typescript");
  incoming.projects!.push({ name: "Tiny Tools", description: "A set of CLI helpers." });
  const base2 = clone(base);
  const key = (ptr: string) => ({ source: "interview" as const, ref: `interview.md#${ptr}` });
  incoming["x-careerkit"]!.sources!["/work/0/highlights/4"] = key("new-bullet");
  incoming["x-careerkit"]!.sources!["/skills/0/keywords/6"] = key("rust");
  incoming["x-careerkit"]!.sources!["/projects/2"] = key("tiny");
  const { merged, report } = mergeProfiles(base2, incoming);

  it("appends new highlights as added items", () => {
    expect(report.added.map((a) => a.pointer)).toContain("/work/0/highlights/4");
    expect(merged.work![0]!.highlights).toHaveLength(5);
  });

  it("unions skill keywords, appending new ones and ignoring case-only duplicates", () => {
    expect(merged.skills![0]!.keywords).toEqual([...base.skills![0]!.keywords!, "Rust"]);
  });

  it("appends new projects and carries their sources so the result validates", () => {
    expect(merged.projects!.at(-1)!.name).toBe("Tiny Tools");
    expect(validateProfile(merged).errors).toEqual([]);
  });
});

describe("merge-profile CLI", () => {
  const dir = mkdtempSync(join(tmpdir(), "ck-merge-"));
  const baseFile = join(FIXTURES, "profile.json");
  const incomingFile = join(FIXTURES, "profile-plus-one-role.json");

  it("--apply writes the merged profile to --out", () => {
    const out = join(dir, "merged.json");
    expect(main([baseFile, incomingFile, "--apply", "--out", out])).toBe(0);
    expect(JSON.parse(readFileSync(out, "utf8"))).toEqual(read("profile-plus-one-role.json"));
  });

  it("--apply without --out is a usage error", async () => {
    expect(await execute(() => main([baseFile, incomingFile, "--apply"]))).toBe(2);
  });

  it("rejects an approvals file with an unknown choice (exit 3)", async () => {
    const approvals = join(dir, "bad.json");
    writeFileSync(approvals, JSON.stringify({ "/work/0/endDate": "maybe" }));
    expect(await execute(() => main([baseFile, incomingFile, "--apply", "--out", join(dir, "x.json"), "--approve", approvals]))).toBe(3);
  });

  it("the bundle runs from a directory with no node_modules", () => {
    const bundle = join(__dirname, "..", "dist", "merge-profile.mjs");
    const work = mkdtempSync(join(tmpdir(), "ck-merge-bundle-"));
    cpSync(bundle, join(work, "merge-profile.mjs"));
    const out = execFileSync("node", [join(work, "merge-profile.mjs"), baseFile, incomingFile], { cwd: work, encoding: "utf8" });
    expect(JSON.parse(out).added).toHaveLength(1);
  });
});
